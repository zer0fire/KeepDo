import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { api } from '../lib/api'
import { COMPANION_HISTORY_LIMIT, companionAIStatusSchema, companionChatInputSchema, companionChatResponseSchema } from '../../shared/companion-ai'
import type { CompanionChatMessage } from '../../shared/companion-ai'

// Provider-independent UI adapter. No key or system prompt is sent from the browser.
export function useCompanionChat(cardId: () => string) {
  const messages = ref<CompanionChatMessage[]>([])
  const draft = ref('')
  const busy = ref(false)
  const error = ref('')
  const statusError = ref('')
  const status = ref<'unknown' | 'loading' | 'enabled' | 'disabled' | 'error'>('unknown')
  const sessions = new Map<string, { messages: CompanionChatMessage[]; draft: string }>()
  let controller: AbortController | null = null
  let statusController: AbortController | null = null
  let generation = 0

  function cancel() {
    generation++
    controller?.abort()
    controller = null
    busy.value = false
  }
  watch(cardId, (id, previous) => {
    if (previous) sessions.set(previous, { messages: messages.value, draft: draft.value })
    cancel()
    messages.value = sessions.get(id)?.messages || []
    draft.value = sessions.get(id)?.draft || ''
    error.value = ''
  })

  async function checkStatus() {
    statusController?.abort()
    const pending = new AbortController()
    statusController = pending
    status.value = 'loading'
    statusError.value = ''
    try {
      const result = companionAIStatusSchema.parse(await api<unknown>('/api/companion/status', {
        signal: AbortSignal.any([pending.signal, AbortSignal.timeout(10_000)]),
      }))
      if (pending.signal.aborted) return
      status.value = result.data.enabled ? 'enabled' : 'disabled'
    } catch (cause) {
      if (pending.signal.aborted) return
      status.value = 'error'
      statusError.value = cause instanceof Error ? cause.message : 'AI 状态加载失败，请重试'
    } finally {
      if (statusController === pending) statusController = null
    }
  }

  async function send() {
    // The chat request is authoritative; a stale or failed status check must not block retries.
    if (busy.value) return null
    const parsed = companionChatInputSchema.safeParse({ cardId: cardId(), message: draft.value, history: messages.value.slice(-COMPANION_HISTORY_LIMIT) })
    if (!parsed.success) { error.value = '请输入 1～1000 字的聊天内容'; return null }
    const turn = ++generation
    const pending = new AbortController()
    controller = pending
    busy.value = true
    error.value = ''
    try {
      const result = companionChatResponseSchema.parse(await api<unknown>('/api/companion/chat', {
        method: 'POST', body: JSON.stringify(parsed.data),
        signal: AbortSignal.any([pending.signal, AbortSignal.timeout(95_000)]),
      }))
      if (turn !== generation) return null
      statusController?.abort()
      statusController = null
      status.value = 'enabled'
      statusError.value = ''
      messages.value = [
        ...messages.value.slice(-(COMPANION_HISTORY_LIMIT - 2)),
        { role: 'user', content: parsed.data.message },
        { role: 'assistant', content: result.data.reply },
      ]
      draft.value = ''
      return result.data.reply
    } catch (cause) {
      if (turn !== generation) return null
      error.value = cause instanceof Error ? cause.message : '暂时没有收到回复，消息已保留，请重试'
      return null
    } finally {
      if (turn === generation) { busy.value = false; controller = null }
    }
  }

  onBeforeUnmount(() => { cancel(); statusController?.abort(); sessions.clear() })
  return { messages, draft, busy, error, status, statusError, cancel, checkStatus, send, canSend: computed(() => !busy.value && Boolean(draft.value.trim())) }
}
