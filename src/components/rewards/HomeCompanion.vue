<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { Cookie, Heart, MessageCircle, Shuffle, X } from '@lucide/vue'
import { PetBehaviorMachine } from 'sprite-pet'
import type { BehaviorEvent } from 'sprite-pet'
import { fitCompanionPosition } from '../../../shared/companion'
import { useCardRewardDemo } from '../../composables/useCardRewardDemo'
import CompanionAvatar from './CompanionAvatar.vue'
import CompanionChatDrawer from './CompanionChatDrawer.vue'

const { state, activeCompanion, reaction, care, setCompanionHidden, saveCompanionPosition, isDrawerOpen, drawerView } = useCardRewardDemo()
const root = useTemplateRef<HTMLElement>('companionRoot')
const panel = useTemplateRef<HTMLElement>('companionPanel')
const avatar = useTemplateRef<HTMLButtonElement>('companionAvatar')
const position = ref({ x: 0, y: 0 })
const positioned = ref(false)
const dragging = ref(false)
const chatOpen = ref(false)
const hovered = ref(false)
const focused = ref(false)
const pinned = ref(false)
const dismissed = ref(false)
const speechVisible = ref(false)
const speech = ref(activeCompanion.value.companion.greeting)
const screen = ref({ width: 0, height: 0 })
const panelSize = ref({ width: 224, height: 180 })
const controlsVisible = computed(() => !dismissed.value && !dragging.value && (hovered.value || focused.value || pinned.value))
const panelVisible = computed(() => !isDrawerOpen.value && !chatOpen.value && (controlsVisible.value || speechVisible.value))
const panelStyle = computed(() => {
  const width = Math.min(panelSize.value.width, screen.value.width)
  const height = panelSize.value.height
  const above = position.value.y - height
  const below = position.value.y + size().height
  const point = fitCompanionPosition({
    x: position.value.x + (size().width - width) / 2,
    y: above >= 8 || below + height > screen.value.height - 8 ? above : below,
  }, screen.value, { width, height })
  return { left: `${point.x - position.value.x}px`, top: `${point.y - position.value.y}px` }
})
const idleLines = [
  '记得喝口水，伸个懒腰呀。',
  '慢慢来，小小的一步也很棒。',
  '我在这里，陪你把今天过好。',
  '窗外有没有什么好看的风景？',
  '专心做你的事吧，我会乖乖陪着你。',
  '偶尔发会儿呆，也是在给自己充电。',
  '今天有没有遇到一件开心的小事？',
]
const machine = new PetBehaviorMachine({
  startedAt: performance.now(),
  config: { sleepAfterMs: 45_000, autonomousBehaviors: ['idle'], autonomousIntervalMs: [12_000, 18_000] },
})
const behavior = ref(machine.snapshot.behavior)
const mood = computed(() => behavior.value === 'click' ? 'happy' : behavior.value)
const affection = computed(() => state.value.companion.affection[activeCompanion.value.id] || 0)
const affectionLabel = computed(() => affection.value >= 80 ? '最好的朋友' : affection.value >= 30 ? '渐渐熟悉' : '初次相遇')
let start: { pointerId: number; clientX: number; clientY: number; x: number; y: number } | null = null
let moved = false
let timer: ReturnType<typeof setInterval> | undefined
let idleTimer: ReturnType<typeof setTimeout> | undefined
let speechTimer: ReturnType<typeof setTimeout> | undefined
let hoverTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined

function dispatch(event: BehaviorEvent) {
  behavior.value = machine.dispatch(event, performance.now()).behavior
}
function viewport() {
  return { width: window.visualViewport?.width ?? window.innerWidth, height: window.visualViewport?.height ?? window.innerHeight }
}
function size() {
  return { width: root.value?.offsetWidth || 156, height: root.value?.offsetHeight || 187 }
}
function fit(point: { x: number; y: number }) {
  return fitCompanionPosition(point, viewport(), size())
}
function restorePosition() {
  screen.value = viewport()
  const pet = size()
  const saved = state.value.companion.position
  position.value = fit(saved
    ? { x: saved.x * Math.max(0, screen.value.width - pet.width), y: saved.y * Math.max(0, screen.value.height - pet.height) }
    : { x: screen.value.width - pet.width - 20, y: screen.value.height - pet.height - 24 })
  positioned.value = true
}
function measurePanel() {
  if (panel.value?.offsetWidth && panel.value.offsetHeight) {
    panelSize.value = { width: panel.value.offsetWidth, height: panel.value.offsetHeight }
  }
}
function say(message: string) {
  if (speechTimer) clearTimeout(speechTimer)
  speech.value = message
  speechVisible.value = true
  speechTimer = setTimeout(() => { speechVisible.value = false }, 6_500)
  scheduleIdleSpeech()
}
function scheduleIdleSpeech() {
  if (idleTimer) clearTimeout(idleTimer)
  idleTimer = setTimeout(() => {
    if (document.hidden || state.value.companion.hidden || dragging.value || controlsVisible.value || document.querySelector('dialog[open]')) {
      scheduleIdleSpeech()
      return
    }
    const lines = [activeCompanion.value.companion.greeting, ...idleLines].filter(line => line !== speech.value)
    say(lines[Math.floor(Math.random() * lines.length)]!)
  }, 45_000 + Math.random() * 55_000)
}
function enter(event: PointerEvent) {
  if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
  if (hoverTimer) clearTimeout(hoverTimer)
  hovered.value = true
  dismissed.value = false
  dispatch({ type: 'pointer-enter' })
}
function leave() {
  if (hoverTimer) clearTimeout(hoverTimer)
  hoverTimer = setTimeout(() => { hovered.value = false }, 200)
  dispatch({ type: 'pointer-leave' })
}
function focusIn() {
  focused.value = true
  dismissed.value = false
}
function focusOut(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !root.value?.contains(event.relatedTarget)) focused.value = false
}
function dismiss() {
  pinned.value = false
  dismissed.value = true
  speechVisible.value = false
  scheduleIdleSpeech()
}
function dismissWithKeyboard(event: KeyboardEvent) {
  if (!panelVisible.value) return
  event.preventDefault()
  avatar.value?.focus()
  dismiss()
}
function outsidePointerDown(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) dismiss()
}
function visibilityChanged() {
  dismiss()
}
function hide() {
  dismiss()
  setCompanionHidden(true)
}
function persistPosition() {
  const screen = viewport()
  const pet = size()
  saveCompanionPosition({
    x: position.value.x / Math.max(1, screen.width - pet.width),
    y: position.value.y / Math.max(1, screen.height - pet.height),
  })
}
function pointerDown(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  const target = event.currentTarget as HTMLButtonElement
  target.setPointerCapture(event.pointerId)
  start = { pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY, ...position.value }
  moved = false
  dispatch({ type: 'pointer-down' })
}
function pointerMove(event: PointerEvent) {
  if (!start || start.pointerId !== event.pointerId) return
  const dx = event.clientX - start.clientX
  const dy = event.clientY - start.clientY
  if (!moved && Math.hypot(dx, dy) < 6) return
  if (!moved) {
    moved = true
    dragging.value = true
    pinned.value = false
    dismissed.value = true
    dispatch({ type: 'drag-start', facing: dx < 0 ? 'left' : 'right' })
    say('要带我去哪里呀？')
  }
  position.value = fit({ x: start.x + dx, y: start.y + dy })
}
function pointerEnd(event: PointerEvent) {
  if (!start || start.pointerId !== event.pointerId) return
  start = null
  if (dragging.value) {
    dragging.value = false
    dispatch({ type: 'drag-end' })
    persistPosition()
    say('这里也不错，我就陪在这里啦。')
  }
  if (event.type === 'pointercancel') moved = true
  dispatch({ type: 'pointer-up' })
}
function pet(event: MouseEvent) {
  if (moved && event.detail !== 0) return
  pinned.value = true
  dismissed.value = false
  care('pet')
}
function moveWithKeyboard(event: KeyboardEvent) {
  const directions: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  const delta = directions[event.key]
  if (!delta) return
  event.preventDefault()
  const step = event.shiftKey ? 40 : 16
  position.value = fit({ x: position.value.x + delta[0] * step, y: position.value.y + delta[1] * step })
  persistPosition()
  dispatch({ type: 'activity' })
}
function changeCompanion() {
  drawerView.value = 'collection'
  isDrawerOpen.value = true
}
function chatReply(message: string) {
  say(message.length > 55 ? `${message.slice(0, 55)}…` : message)
  dispatch({ type: 'trigger', behavior: 'click', durationMs: 1_800 })
}

watch(reaction, (value) => {
  say(value.message)
  dispatch({ type: 'trigger', behavior: value.kind === 'celebrate' ? 'celebrate' : 'click', durationMs: 1_800 })
})
watch(() => activeCompanion.value.id, () => { say(activeCompanion.value.companion.greeting) })
watch(() => state.value.companion.hidden, async (hidden) => {
  dismiss()
  if (!hidden) { await nextTick(); restorePosition() }
})
watch(() => state.value.companion.position, () => { if (!dragging.value) restorePosition() })
watch([panelVisible, controlsVisible, speech], async () => {
  await nextTick()
  measurePanel()
})
onMounted(() => {
  restorePosition()
  resizeObserver = new ResizeObserver(() => {
    measurePanel()
    if (!dragging.value) restorePosition()
  })
  if (root.value) resizeObserver.observe(root.value)
  if (panel.value) resizeObserver.observe(panel.value)
  window.addEventListener('resize', restorePosition)
  window.visualViewport?.addEventListener('resize', restorePosition)
  document.addEventListener('pointerdown', outsidePointerDown)
  document.addEventListener('visibilitychange', visibilityChanged)
  scheduleIdleSpeech()
  timer = setInterval(() => {
    if (!document.hidden && !state.value.companion.hidden && !isDrawerOpen.value && !chatOpen.value) behavior.value = machine.tick(performance.now()).behavior
  }, 500)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  if (idleTimer) clearTimeout(idleTimer)
  if (speechTimer) clearTimeout(speechTimer)
  if (hoverTimer) clearTimeout(hoverTimer)
  resizeObserver?.disconnect()
  window.removeEventListener('resize', restorePosition)
  window.visualViewport?.removeEventListener('resize', restorePosition)
  document.removeEventListener('pointerdown', outsidePointerDown)
  document.removeEventListener('visibilitychange', visibilityChanged)
})
</script>

<template>
  <aside v-show="!state.companion.hidden" ref="companionRoot" class="home-companion" :class="{ dragging }" :style="{ left: `${position.x}px`, top: `${position.y}px`, visibility: positioned ? 'visible' : 'hidden' }" aria-label="首页陪伴伙伴" @pointerenter="enter" @pointerleave="leave" @focusin="focusIn" @focusout="focusOut" @keydown.esc.stop="dismissWithKeyboard">
    <button id="home-companion-avatar" ref="companionAvatar" type="button" class="companion-surface" :aria-label="`${activeCompanion.name}，点击摸摸并展开操作，拖动或按方向键移动`" :aria-expanded="controlsVisible" aria-controls="companion-controls" aria-describedby="companion-drag-help" @pointerdown="pointerDown" @pointermove="pointerMove" @pointerup="pointerEnd" @pointercancel="pointerEnd" @lostpointercapture="pointerEnd" @keydown="moveWithKeyboard" @click="pet">
      <CompanionAvatar :look="activeCompanion.companion" :mood="mood" />
    </button>
    <div v-show="panelVisible" ref="companionPanel" class="companion-panel" :style="panelStyle">
      <div class="companion-speech"><p role="status" aria-live="polite" aria-atomic="true">{{ speech }}</p></div>
      <div v-show="controlsVisible" id="companion-controls" class="companion-toolbar" role="group" aria-label="伙伴操作">
        <div class="companion-name"><span>{{ activeCompanion.name.split(' · ')[0] }}</span><span :title="`亲密度 ${affection}/100 · ${affectionLabel}`"><Heart class="h-3 w-3" />{{ affection }}</span><button id="companion-hide" type="button" aria-label="收起伙伴，可从成长收藏入口唤回" title="收起伙伴" @click="hide"><X class="h-3.5 w-3.5" /></button></div>
        <div class="companion-actions">
          <button id="companion-feed" type="button" title="每日小饼干，亲密度 +5" aria-label="给伙伴喂小饼干" @click="care('feed')"><Cookie class="h-3.5 w-3.5" /><span>喂食</span></button>
          <button id="companion-change" type="button" aria-label="打开图鉴更换伙伴" @click="changeCompanion"><Shuffle class="h-3.5 w-3.5" /><span>换伙伴</span></button>
        </div>
        <button id="companion-chat" type="button" class="companion-chat" aria-label="打开与伙伴的 AI 聊天" @click="chatOpen = true"><MessageCircle class="h-3.5 w-3.5" />聊一聊</button>
      </div>
    </div>
    <p id="companion-drag-help" class="sr-only">悬停、点击或聚焦角色可展开喂食、换伙伴和聊天操作。拖动角色可移动位置。按方向键移动，Shift 加方向键快速移动，Enter 或空格摸摸，Escape 收起操作。</p>
  </aside>
  <CompanionChatDrawer :open="chatOpen" :card="activeCompanion" @close="chatOpen = false" @reply="chatReply" />
</template>

<style scoped>
@reference "../../style.css";
.home-companion { position: fixed; z-index: 35; width: 80px; max-width: 100vw; user-select: none; -webkit-user-select: none; }
.companion-panel { position: absolute; width: 224px; max-width: 100vw; max-height: 100dvh; overflow-y: auto; padding-block: 6px; }
.companion-speech { @apply rounded-2xl border border-violet-200 bg-white/95 px-3 py-2 text-[11px] leading-5 text-slate-600 shadow-sm dark:border-violet-800 dark:bg-slate-900/95 dark:text-slate-300; overflow-wrap: anywhere; }
.companion-surface { display: block; margin: 0 auto; width: 144px; max-width: 100%; height: 187px; touch-action: none; cursor: grab; border-radius: 2rem; }.companion-surface:focus-visible { outline: 2px dashed #a78bfa; outline-offset: -8px; }.dragging .companion-surface { cursor: grabbing; }
.companion-toolbar { @apply mt-1 rounded-xl border border-violet-100 bg-white/95 px-2.5 py-2 shadow-sm dark:border-slate-700 dark:bg-slate-900/95; }
.companion-name { @apply flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200; }.companion-name > span:nth-child(2) { @apply ml-auto flex items-center gap-1 text-[10px] font-medium text-rose-500; }
.companion-name button { @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-violet-500 dark:hover:bg-slate-800; }
.companion-actions { @apply mt-1.5 flex gap-1 border-t border-slate-100 pt-1 dark:border-slate-800; }.companion-actions button { @apply inline-flex min-h-8 flex-1 items-center justify-center gap-1 rounded-lg text-[10px] text-slate-500 hover:bg-violet-50 hover:text-violet-600 focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-slate-400 dark:hover:bg-violet-950 dark:hover:text-violet-200; }
.companion-chat { @apply mt-1 inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-lg bg-violet-50 text-[11px] font-medium text-violet-600 hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-violet-500 dark:bg-violet-950 dark:text-violet-200 dark:hover:bg-violet-900; }
@media (pointer: coarse) { .companion-actions button { min-height: 44px; }.companion-name button { min-width: 44px; min-height: 44px; }.companion-chat { min-height: 44px; } }
@media (height < 400px) { .companion-surface { width: 94px; height: 122px; }.companion-speech { min-height: 0; font-size: 10px; line-height: 15px; padding-block: 4px; }.companion-toolbar { padding-block: 5px; } }
</style>
