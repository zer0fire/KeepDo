# 首页伙伴与抽卡 Demo

调研与接入日期：2026-12-01。

## 调研对象

| 项目 | 适用体验 | 本次决策 |
| --- | --- | --- |
| [sprite-pet](https://github.com/cixiangtao/sprite-pet) | TypeScript 浏览器宠物运行时，提供精灵图渲染、拖动浮层及独立的行为状态机 | 已通过 npm 安装 0.5.1，使用 `PetBehaviorMachine` 驱动原创 SVG 角色 |
| [pixi-live2d-display](https://github.com/guansss/pixi-live2d-display) | PixiJS 集成 Live2D，适合更精细的人物动作及看板娘 | 后续角色表现层候选；需准备模型及其使用授权，本轮不引入 Pixi 和 Cubism |
| [Live2D Widget](https://github.com/stevenjoezhang/live2d-widget) | 网站看板娘、提示和交互的参考实现 | 借鉴陪伴形式；仓库不含人物模型，不直接注入远程 widget 脚本 |
| [webmeji](https://github.com/lars-rooij/webmeji) | Shimeji 风格网页宠物，可走动、攀爬、悬停回应，支持鼠标及手指拖动 | 适合借鉴未来的漫游动作；本次先保持伙伴在用户选择的位置，减少工作区干扰 |

以上资料来自各项目 README / 文档。库的代码许可证与人物、贴图、模型素材的授权分别核对。`sprite-pet` 标注 MIT，安装包不附带宠物美术素材；本次未复用第三方人物资源，也未接入模型下载地址。具体使用版本的接口以本地 `node_modules/sprite-pet/dist/index.d.ts` 为准，避免把仓库最新分支接口当成已安装版本。

## 体验闭环

当天有效打卡保存成功 → 增加 1 次抽卡机会 → 开包获得伙伴 → 收藏角色 → 邀请到首页 → 拖动、摸摸和喂食陪伴。

抽卡机会仅由真实行动完成并保存后结算，新收藏从 0 次开始；已有收藏和次数保留。

- 免费初始伙伴：芽芽。免费陪伴不自动算作抽卡收藏。
- 角色卡池：10 位像素女孩，分为森林和星空两个主题，稀有度与概率沿用抽卡 demo。
- 卡牌和首页共用角色外观，原卡牌 ID 保留，不清空已有抽卡记录。
- 已获得的角色可以设为陪伴；未获得的角色只展示图鉴预览。
- 默认只显示角色本体，名称、气泡、亲密度与操作隐藏。悬停、点击或键盘聚焦后显示操作；悬停移出后收起，点击展开后可点击外部或按 Escape 收起。
- 空闲时每隔 45～100 秒随机展示一句本地闲聊，约 6.5 秒后消失，不展开工具栏，也不请求 AI。连续两句不重复；后台、角色隐藏、拖动、操作展开或原生抽屉打开期间跳过闲聊，卸载时清理定时器。
- 点击角色摸摸；每日每位伙伴首次摸摸 +1 亲密度，首次喂食 +5。打卡奖励结算时当前伙伴 +2；批量结算为一次回应，最高 100。
- 无饥饿倒计时、惩罚、付费或道具消耗；重复摸摸依然有反馈，但同一天不反复加亲密度。
- 只在「今日专注」显示；可收起，从成长收藏入口唤回。

## 实现位置

- `shared/reward-demo.ts`：人物定义、外观参数、卡池、抽卡状态和旧数据兼容。
- `shared/companion.ts`：陪伴状态校验、角色解锁判断、亲密度与位置边界。
- `src/composables/useCardRewardDemo.ts`：账号隔离的本机保存、角色切换、打卡回应与抽屉状态。
- `src/components/rewards/CompanionAvatar.vue`：40×48 整数网格 SVG 像素小人，三种发型、五种饰品；硬边轮廓、方块五官和 `steps()` 跳帧的待机、挥手、庆祝动画。卡面与首页共用，不使用平滑曲线或渐变绘制角色。
- `src/components/rewards/HomeCompanion.vue`：`sprite-pet` 行为状态机、Pointer Events 拖动、键盘移动与照料操作。
- `src/components/rewards/RewardCard.vue` / `CardRewardDrawer.vue`：角色卡面、图鉴与「邀请到首页」。

使用 `PetBehaviorMachine` 的 `dispatch(event, performance.now())`、`tick(performance.now())` 与 `snapshot.behavior`，不使用库的 DOM / Canvas 宿主。Vue 控制生命周期，卸载时清理计时器、监听器和 ResizeObserver。页面隐藏、伙伴收起及抽卡或聊天抽屉打开期间不推进定时状态。

位置用角色本体在视口内可移动范围的比例保存，展开操作和气泡不会改变角色位置；操作面板根据上下空间选择方向，并限制在视口内。拖动设置 Pointer Capture，并区分点击、拖动、取消，避免放下角色误触摸摸。系统启用减少动态效果时关闭角色 CSS 动画；键盘可操作，反馈使用状态提示，浮层不抢焦点。

## 数据和后续升级

伙伴状态与抽卡 demo 一样只保存在本机，按账号区分，不包含在账号完整备份内。AI 聊天新增独立的服务端接口，不新增数据库迁移。旧数据缺少 `companion` 字段时自动填入默认陪伴设置，保留原机会和收藏。

未来接入服务端时，把角色定义和用户解锁、当前出场角色、亲密度分开保存，使用现有认证与版本校验。角色静态定义可增加精灵图 manifest 或 Live2D 模型路径，用新的渲染组件替换 SVG；抽卡、图鉴与伙伴身份关系继续复用。不要把未经授权的第三方模型直接打包，也不要将实时 AI 出图作为打卡或抽卡保存事务的前置条件。

## AI 文字互动

「聊一聊」打开右侧原生聊天抽屉，使用当前出场伙伴的角色设定。消息以纯文本显示。请求失败或取消不清空输入；关闭抽屉保留草稿并中止等待，不把迟到回复加入聊天。更换伙伴时隔离各角色的本页对话。页面卸载或刷新后聊天清空，不写数据库、localStorage 或账号备份。

### 服务端环境

复制 `.dev.vars.example` 为 `.dev.vars`，填写后重启 Worker。线上密钥使用 `pnpm exec wrangler secret put AI_API_KEY`；其他变量通过 Cloudflare Worker 设置或 Wrangler 的 `vars` 配置。不要在日志、Git 或 `VITE_` 变量中保存密钥。

| 变量 | 用途 |
| --- | --- |
| `AI_PROVIDER` | 可选，默认 `openai`；本机或内网 Ollama 设置为 `ollama` |
| `AI_API_KEY` | OpenAI 兼容服务必填，Ollama 可省略；仅服务端使用的 Bearer 密钥 |
| `AI_BASE_URL` | 必填，通常使用 HTTPS；本机或内网 Ollama 允许 HTTP。自动拼接 `/chat/completions`，Ollama 根地址自动补全 `/v1`；也支持完整接口地址。不能带凭据、查询参数或 hash |
| `AI_MODEL` | 必填，服务商支持的模型标识，需支持 system/user/assistant 与 `max_tokens` |
| `AI_SYSTEM_PROMPT` | 可选，部署者补充的语气和角色约定，最多使用前 8000 字符 |

所有服务配置均为空时显示聊天未开启；部分配置缺失时返回配置错误，连接失败时提供重试提示。状态检测仅用于提示，输入有效文字且未等待回复时即可发送，成功后恢复已启用状态。Ollama 示例为 `AI_PROVIDER="ollama"`、`AI_BASE_URL="http://localhost:11434"` 和已安装模型的 `AI_MODEL`。当前使用非流式 Chat Completions 适配器，无专用供应商 SDK；如供应商需要额外参数，请在 `requestCompanionReply` 统一适配。

### 接口约定

接口要求登录，Web 写操作校验同源，原生客户端沿用 `/api/native/companion/*` 和原生令牌通道。

| 接口 | 响应 |
| --- | --- |
| `GET /api/companion/status` | `{ "data": { "enabled": false } }`，只返回是否启用 |
| `POST /api/companion/chat` | `{ "data": { "reply": "做得很好，一起慢慢来！" } }` |

聊天请求示例：

```json
{
  "cardId": "forest-01",
  "message": "今天终于完成了阅读目标",
  "history": [
    { "role": "user", "content": "今天有点没动力" },
    { "role": "assistant", "content": "先翻开一页就很好，我陪你。" }
  ]
}
```

`message` 为 1～1000 字符，`history` 可省略或包含最多 12 条消息，必须按 user/assistant 成对交替；不接受客户端 `system`、模型或任意额外字段。JSON 请求体上限 32 KiB。每账号每分钟最多 10 次、每 UTC 日最多 100 次有效请求，调用失败也消耗已计入次数。频控复用现有 `auth_rate_limits`。OpenAI 兼容服务上游超时 20 秒，Ollama 为 90 秒，前端等待上限 95 秒。响应体上限 64 KiB，回复最多 2000 字符，不跟随重定向。异常返回友好文案，不透传服务商正文。

基础 system prompt 在 `server/companion-prompt.ts`，由基础约定、部署者补充、服务端卡池角色设定组成。默认自然中文短回复、轻量鼓励，不催促打卡，坦诚 AI 身份。只提供角色设定与本次聊天，不自动读取日记或行动数据；AI 没有业务工具权限，不修改机会、亲密度或任何账号状态。当前角色 ID 只选择聊天口吻，不作为服务端解锁凭证。

后续扩展入口：`shared/companion-ai.ts` 维护请求响应校验；`server/companion-ai.ts` 的 `requestCompanionReply` 负责模型调用；`src/composables/useCompanionChat.ts` 负责上下文、取消与重试；`CompanionChatDrawer.vue` 负责文字 UI。将来增加流式回复、语音或受控工具时可在这些边界扩展。

## 验证

自动验证覆盖旧存储升级、未解锁角色拦截、亲密度上限、每日喂食与摸摸去重、伙伴之间状态隔离、位置边界，以及已安装 `sprite-pet` 的拖动、庆祝、睡眠和唤醒状态流转。构建包含前后端类型检查。

自动测试另覆盖 AI 入参、system 角色拦截、服务端角色注入、上游错误/超限/重定向、取消、账号频控与 Web/原生鉴权，以及 Ollama 地址适配、可选密钥、状态检测与发送重试。已通过本地 Worker 向配置的 Ollama 发起真实聊天请求，返回 HTTP 200 和有效回复。页面的鼠标、触摸和视觉实机验收仍需人工完成。

人工体验入口：「今日专注」的右下方伙伴，以及成长收藏的抽卡和图鉴。检查桌面鼠标、移动端触摸、键盘移动、调整窗口、收起唤回、刷新后恢复和减少动态效果。
