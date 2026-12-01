import { z } from "zod";
import { companionChatInputSchema } from "../shared/companion-ai.ts";
import type { CompanionChatInput } from "../shared/companion-ai.ts";
import { demoCards } from "../shared/reward-demo.ts";
import { buildCompanionSystemPrompt } from "./companion-prompt.ts";
import { HttpError, json, readLimitedBytes } from "./http.ts";
import type { Env, User } from "./types.ts";

const upstreamResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().trim().min(1).max(2000) }),
      }),
    )
    .min(1),
});

function isLocalHost(hostname: string) {
  if (hostname === "localhost" || hostname === "[::1]") return true;
  if (/^\[(?:fc|fd)[0-9a-f]{2}:/i.test(hostname)) return true;
  const parts = hostname.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second] = parts;
  return first === 127 || first === 10 || (first === 192 && second === 168) || (first === 172 && second! >= 16 && second! <= 31);
}

function configuration(env: Env) {
  const key = env.AI_API_KEY?.trim();
  const baseUrl = env.AI_BASE_URL?.trim();
  const model = env.AI_MODEL?.trim();
  const provider = env.AI_PROVIDER?.trim() || "openai";
  if (!key && !baseUrl && !model && !env.AI_PROVIDER?.trim()) return null;
  if (!["openai", "ollama"].includes(provider)) throw new HttpError(503, "AI_PROVIDER 配置不正确，请使用 openai 或 ollama");
  if (!baseUrl || !model || (provider === "openai" && !key))
    throw new HttpError(
      503,
      "AI 配置不完整，请检查服务端 AI_BASE_URL、AI_MODEL，以及 OpenAI 兼容服务的 AI_API_KEY",
    );
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new HttpError(503, "AI 服务地址配置不正确，请联系站点维护者");
  }
  const localOllama = provider === "ollama" && isLocalHost(url.hostname);
  if ((url.protocol !== "https:" && !(localOllama && url.protocol === "http:")) || url.username || url.password || url.search || url.hash) {
    throw new HttpError(503, "AI 服务地址须使用 HTTPS；本机或内网 Ollama 可使用 HTTP，地址不能含凭据和查询参数");
  }
  let path = url.pathname.replace(/\/+$/, "");
  if (provider === "ollama" && !path) path = "/v1";
  url.pathname = path.endsWith("/chat/completions") ? path : `${path}/chat/completions`;
  return { url: url.href, key, model, timeout: provider === "ollama" ? 90_000 : 20_000 };
}

// Separate provider adapter: future streaming / voice / tools can replace this function.
export async function requestCompanionReply(
  env: Env,
  input: CompanionChatInput,
  signal?: AbortSignal,
): Promise<string> {
  const config = configuration(env);
  if (!config)
    throw new HttpError(503, "AI 互动尚未启用，请先配置服务端 AI 环境变量");
  const card = demoCards.find((item) => item.id === input.cardId);
  if (!card) throw new HttpError(400, "伙伴不存在，请重新选择");
  const requestSignal = AbortSignal.any([
    AbortSignal.timeout(config.timeout),
    ...(signal ? [signal] : []),
  ]);
  try {
    const response = await fetch(config.url, {
      method: "POST",
      redirect: "manual",
      signal: requestSignal,
      headers: {
        "Content-Type": "application/json",
        ...(config.key ? { Authorization: `Bearer ${config.key}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        stream: false,
        max_tokens: 512,
        messages: [
          {
            role: "system",
            content: buildCompanionSystemPrompt(card, env.AI_SYSTEM_PROMPT),
          },
          ...input.history,
          { role: "user", content: input.message },
        ],
      }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 429)
        throw new HttpError(503, "AI 服务繁忙，请稍后再聊");
      throw new HttpError(502, "伙伴暂时没有连上 AI 服务，请稍后重试");
    }
    const bytes = await readLimitedBytes(response, 64 * 1024);
    const parsed = upstreamResponseSchema.safeParse(
      JSON.parse(new TextDecoder().decode(bytes)),
    );
    if (!parsed.success)
      throw new HttpError(502, "AI 回复格式异常，请稍后重试");
    return parsed.data.choices[0]!.message.content;
  } catch (cause) {
    if (requestSignal.aborted)
      throw new HttpError(504, "伙伴思考超时，请稍后重新发送");
    if (cause instanceof HttpError && cause.status !== 413) throw cause;
    if (cause instanceof TypeError && cause.message === "fetch failed") {
      throw new HttpError(
        502,
        "无法连接 AI 服务，请检查服务地址、端口和网络后重试",
      );
    }
    // Never expose provider error bodies, credentials, or prompts to clients / logs.
    throw new HttpError(502, "伙伴暂时没有连上 AI 服务，请稍后重试");
  }
}

async function limitChat(env: Env, user: User) {
  const now = Math.floor(Date.now() / 1000);
  const minuteEnd = Math.floor(now / 60) * 60 + 60;
  const dayEnd = Math.floor(now / 86400) * 86400 + 86400;
  for (const rule of [
    { period: "minute", expires: minuteEnd, limit: 10 },
    { period: "day", expires: dayEnd, limit: 100 },
  ]) {
    const result = await env.DB.prepare(
      `INSERT INTO auth_rate_limits (key, attempts, expires_at) VALUES (?, 1, ?)
      ON CONFLICT(key) DO UPDATE SET attempts = CASE WHEN expires_at <= ? THEN 1 ELSE attempts + 1 END,
      expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`,
    )
      .bind(`companion-ai:${rule.period}:${user.id}`, rule.expires, now, now)
      .first<{ attempts: number }>();
    if (!result || result.attempts > rule.limit)
      throw new HttpError(
        429,
        rule.period === "minute"
          ? "聊得有点快啦，请稍后再发"
          : "今天的 AI 对话次数已用完，明天再聊吧",
      );
  }
}

export async function handleCompanionAI(
  request: Request,
  env: Env,
  user: User,
  path: string,
): Promise<Response> {
  if (path === "/api/companion/status") {
    if (request.method !== "GET") throw new HttpError(405, "不支持此请求方法");
    return json({ data: { enabled: Boolean(configuration(env)) } });
  }
  if (path !== "/api/companion/chat") throw new HttpError(404, "接口不存在");
  if (request.method !== "POST") throw new HttpError(405, "不支持此请求方法");
  if (!request.headers.get("Content-Type")?.includes("application/json"))
    throw new HttpError(415, "请使用 JSON 请求");
  const bytes = await readLimitedBytes(request, 32 * 1024);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new HttpError(400, "JSON 格式不正确");
  }
  const parsed = companionChatInputSchema.safeParse(body);
  if (!parsed.success)
    throw new HttpError(400, "聊天内容格式不正确，请缩短消息后重试");
  if (!demoCards.some((card) => card.id === parsed.data.cardId))
    throw new HttpError(400, "伙伴不存在，请重新选择");
  if (!configuration(env))
    throw new HttpError(503, "AI 互动尚未启用，请先配置服务端 AI 环境变量");
  await limitChat(env, user);
  const reply = await requestCompanionReply(env, parsed.data, request.signal);
  return json({ data: { reply } });
}
