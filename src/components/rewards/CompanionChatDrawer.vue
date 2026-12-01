<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import { MessageCircle, Send, X } from '@lucide/vue'
import type { DemoCard } from '../../../shared/reward-demo'
import { useCompanionChat } from '../../composables/useCompanionChat'
import { useNativeDialog } from '../../composables/useNativeDialog'
import CompanionAvatar from './CompanionAvatar.vue'

const props = defineProps<{ open: boolean; card: DemoCard }>()
const emit = defineEmits<{ close: []; reply: [message: string] }>()
const { messages, draft, busy, error, status, statusError, cancel, checkStatus, send, canSend } = useCompanionChat(() => props.card.id)
const { handleClose, handleBackdrop } = useNativeDialog('chatDrawer', () => props.open, () => emit('close'))
const conversation = useTemplateRef<HTMLElement>('conversation')

watch(() => props.open, open => {
  if (open) void checkStatus()
  else cancel()
}, { immediate: true })
watch([messages, busy], async () => {
  await nextTick()
  conversation.value?.scrollTo({ top: conversation.value.scrollHeight })
})
async function submit() {
  const reply = await send()
  if (reply) emit('reply', reply)
}
function shortcut(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.isComposing && (event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    void submit()
  }
}
</script>

<template>
  <dialog ref="chatDrawer" class="app-drawer drawer-sm overflow-hidden bg-slate-50 p-0 text-slate-900 dark:bg-slate-950 dark:text-slate-100" aria-labelledby="companion-chat-title" @close="handleClose" @cancel.prevent="emit('close')" @click="handleBackdrop">
    <div class="flex h-full min-h-0 flex-col">
      <header class="drawer-header flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
        <div class="h-16 w-14 shrink-0"><CompanionAvatar :look="card.companion" :mood="busy ? 'idle' : 'happy'" /></div>
        <div class="min-w-0 flex-1"><h2 id="companion-chat-title" class="flex items-center gap-2 text-base font-bold"><MessageCircle class="h-4 w-4 text-violet-500" />和{{ card.name.split(' · ')[0] }}聊聊</h2><p class="mt-1 text-xs text-slate-500 dark:text-slate-400">AI 像素伙伴 · 陪你聊聊今天的小事</p></div>
        <button type="button" autofocus class="drawer-close" aria-label="关闭聊天，保留本页对话和草稿" @click="emit('close')"><X class="h-5 w-5" /></button>
      </header>

      <div ref="conversation" class="min-h-0 flex-1 space-y-4 overflow-y-auto p-5" role="log" aria-label="与伙伴的聊天记录" aria-live="polite" aria-relevant="additions text" :aria-busy="busy">
        <div v-if="!messages.length" class="rounded-2xl border border-violet-100 bg-white p-4 text-sm leading-7 text-slate-600 dark:border-violet-900 dark:bg-slate-900 dark:text-slate-300"><p class="mb-1 text-xs font-semibold text-violet-600 dark:text-violet-300">{{ card.name.split(' · ')[0] }}</p>{{ card.companion.greeting }} 想聊点什么？</div>
        <div v-for="(message, index) in messages" :key="`${card.id}-${index}`" class="flex" :class="message.role === 'user' ? 'justify-end' : 'justify-start'">
          <div class="max-w-[90%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-7" :class="message.role === 'user' ? 'bg-violet-600 text-white' : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'"><p class="mb-1 text-[10px] opacity-70">{{ message.role === 'user' ? '你' : card.name.split(' · ')[0] }}</p>{{ message.content }}</div>
        </div>
        <template v-if="busy"><div class="ml-auto max-w-[90%] whitespace-pre-wrap break-words rounded-2xl bg-violet-600 px-4 py-3 text-sm leading-7 text-white">{{ draft }}</div><p class="text-xs text-violet-600 dark:text-violet-300">{{ card.name.split(' · ')[0] }}正在想怎么回应你…</p></template>
      </div>

      <footer class="drawer-footer shrink-0 space-y-3 border-t border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <p v-if="status === 'loading'" role="status" class="text-xs text-slate-500 dark:text-slate-400">正在连接伙伴…</p>
        <div v-else-if="status === 'disabled'" role="status" class="rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-800 dark:bg-amber-950 dark:text-amber-200">AI 聊天尚未开启，请先配置服务端 AI 环境变量。<button type="button" class="ml-1 underline underline-offset-4" @click="checkStatus">重新检测</button></div>
        <div v-else-if="status === 'error'" role="alert" class="text-xs leading-6 text-rose-600 dark:text-rose-300">{{ statusError }} <button type="button" class="underline underline-offset-4" @click="checkStatus">重新连接</button></div>
        <p v-if="error" role="alert" class="text-xs leading-6 text-rose-600 dark:text-rose-300">{{ error }}；消息已保留，可重新发送。</p>
        <form class="space-y-2" @submit.prevent="submit">
          <label for="companion-chat-input" class="sr-only">给伙伴的消息</label>
          <textarea id="companion-chat-input" v-model="draft" :disabled="busy" maxlength="1000" rows="3" placeholder="说说今天的小进展，或者只是打个招呼…" class="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-200 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:focus:ring-violet-900" @keydown="shortcut" />
          <div class="flex items-center justify-between gap-2"><span class="text-[10px] text-slate-400">{{ draft.length }}/1000 · Ctrl / ⌘ + Enter 发送</span><button v-if="busy" type="button" class="rounded-lg px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" @click="cancel">取消等待</button><button v-else type="submit" :disabled="!canSend" class="inline-flex min-h-10 items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:opacity-40"><Send class="h-3.5 w-3.5" />发送</button></div>
        </form>
        <p class="text-[10px] leading-5 text-slate-400">发送时会将消息与最近 6 轮对话交给 AI 服务，不会自动读取日记或行动记录。对话仅留在本页，刷新后清空；关闭聊天保留草稿。AI 回复可能不准确。</p>
      </footer>
    </div>
  </dialog>
</template>
