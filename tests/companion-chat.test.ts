import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { createRenderer } from 'vue'
import { createServer } from 'vite'
import type { useCompanionChat as useChat } from '../src/composables/useCompanionChat.ts'

// Use Vite's existing TS resolver for the frontend's extensionless imports.
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
after(() => server.close())
const { useCompanionChat } = await server.ssrLoadModule('/src/composables/useCompanionChat.ts') as { useCompanionChat: typeof useChat }
const renderer = createRenderer({
  insert() {}, remove() {}, createElement: () => ({}), createText: () => ({}), createComment: () => ({}),
  setText() {}, setElementText() {}, parentNode: () => null, nextSibling: () => null, patchProp() {},
})
function setup() {
  let chat!: ReturnType<typeof useChat>
  const app = renderer.createApp({ setup() { chat = useCompanionChat(() => 'forest-01'); return () => null } })
  app.mount({})
  return { chat, unmount: () => app.unmount() }
}

test('状态查询失败或旧状态为未启用时，有内容仍可发送，成功后恢复启用状态', async t => {
  let statusFails = true
  t.mock.method(globalThis, 'fetch', async (path: string | URL | Request, options?: RequestInit) => {
    if (String(path).endsWith('/status')) {
      if (statusFails) throw new Error('状态暂时不可用')
      return Response.json({ data: { enabled: false } })
    }
    assert.equal(options?.method, 'POST')
    assert.deepEqual(JSON.parse(String(options?.body)), { cardId: 'forest-01', message: '你好', history: [] })
    return Response.json({ data: { reply: '你好呀' } })
  })
  for (const expectedStatus of ['error', 'disabled']) {
    const { chat, unmount } = setup()
    t.after(unmount)
    await chat.checkStatus()
    assert.equal(chat.status.value, expectedStatus)
    chat.draft.value = '你好'
    assert.equal(chat.canSend.value, true)
    assert.equal(await chat.send(), '你好呀')
    assert.equal(chat.status.value, 'enabled')
    assert.equal(chat.statusError.value, '')
    assert.equal(chat.draft.value, '')
    assert.deepEqual(chat.messages.value.map(message => message.role), ['user', 'assistant'])
    statusFails = false
  }
})

test('状态查询中也能发送，聊天成功后迟到的未启用响应不能覆盖状态', async t => {
  let resolveStatus!: (response: Response) => void
  let statusSignal: AbortSignal | null | undefined
  t.mock.method(globalThis, 'fetch', (path: string | URL | Request, options?: RequestInit) => {
    if (String(path).endsWith('/status')) {
      statusSignal = options?.signal
      return new Promise<Response>(resolve => { resolveStatus = resolve })
    }
    return Promise.resolve(Response.json({ data: { reply: '已经连上啦' } }))
  })
  const { chat, unmount } = setup()
  t.after(unmount)
  chat.draft.value = '你好'
  const checking = chat.checkStatus()
  assert.equal(chat.status.value, 'loading')
  assert.equal(chat.canSend.value, true)
  assert.equal(await chat.send(), '已经连上啦')
  assert.equal(statusSignal?.aborted, true)
  resolveStatus(Response.json({ data: { enabled: false } }))
  await checking
  assert.equal(chat.status.value, 'enabled')
})

test('发送仅在无内容或处理中禁用，失败保留草稿可重试，取消后不接收迟到回复', async t => {
  let complete!: (response: Response) => void
  let calls = 0
  let signal: AbortSignal | null | undefined
  t.mock.method(globalThis, 'fetch', (_path: string | URL | Request, options?: RequestInit) => {
    calls++
    signal = options?.signal
    return new Promise<Response>(resolve => { complete = resolve })
  })
  const { chat, unmount } = setup()
  t.after(unmount)
  assert.equal(chat.canSend.value, false)
  chat.draft.value = '   '
  assert.equal(chat.canSend.value, false)
  chat.draft.value = '保留这条消息'
  assert.equal(chat.canSend.value, true)
  const failed = chat.send()
  assert.equal(chat.canSend.value, false)
  assert.equal(await chat.send(), null)
  assert.equal(calls, 1)
  complete(Response.json({ error: 'AI 服务暂时不可用' }, { status: 503 }))
  assert.equal(await failed, null)
  assert.equal(chat.draft.value, '保留这条消息')
  assert.equal(chat.canSend.value, true)
  const cancelled = chat.send()
  chat.cancel()
  assert.equal(signal?.aborted, true)
  complete(Response.json({ data: { reply: '迟到回复' } }))
  assert.equal(await cancelled, null)
  assert.deepEqual(chat.messages.value, [])
  assert.equal(chat.draft.value, '保留这条消息')
})
