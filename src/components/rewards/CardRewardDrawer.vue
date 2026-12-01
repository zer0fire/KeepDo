<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { ArrowRight, Check, Gift, Heart, Layers, Sparkles, X } from '@lucide/vue'
import { demoCards, rarityRules } from '../../../shared/reward-demo'
import type { CardRarity, DemoOpening } from '../../../shared/reward-demo'
import { useCardRewardDemo } from '../../composables/useCardRewardDemo'
import { useNativeDialog } from '../../composables/useNativeDialog'
import RewardCard from './RewardCard.vue'

const emit = defineEmits<{ close: [] }>()
const { state, storageError, openPack, drawerView: view, activeCompanion, selectCompanion } = useCardRewardDemo()
const { handleClose, handleBackdrop } = useNativeDialog('rewardDrawer', () => true, () => emit('close'))
const stage = ref<'idle' | 'opening' | 'ready' | 'revealed'>('idle')
const result = ref<DemoOpening | null>(null)
const isNew = ref(false)
const error = ref('')
const notice = ref('')
const statusFilter = ref('all')
const rarityFilter = ref<CardRarity | ''>('')
const themeFilter = ref('')
const selectedCardId = ref('')
const revealButton = useTemplateRef<HTMLButtonElement>('revealButton')
const resultHeading = useTemplateRef<HTMLHeadingElement>('resultHeading')
let timer: ReturnType<typeof setTimeout> | undefined
const counts = computed(() => {
  const entries = new Map<string, number>()
  for (const item of state.value.openings) entries.set(item.cardId, (entries.get(item.cardId) || 0) + 1)
  return entries
})
const collected = computed(() => demoCards.filter(card => counts.value.has(card.id)).length)
const resultCard = computed(() => demoCards.find(card => card.id === result.value?.cardId))
const selectedCard = computed(() => demoCards.find(card => card.id === selectedCardId.value))
const themes = [...new Set(demoCards.map(card => card.theme))]
const cards = computed(() => demoCards.filter(card =>
  (!rarityFilter.value || card.rarity === rarityFilter.value)
  && (!themeFilter.value || card.theme === themeFilter.value)
  && (statusFilter.value === 'all' || (statusFilter.value === 'owned' ? counts.value.has(card.id) : !counts.value.has(card.id))),
))
const recentOpenings = computed(() => state.value.openings.slice(-5).reverse().flatMap(opening => {
  const card = demoCards.find(item => item.id === opening.cardId)
  return card ? [{ ...opening, card }] : []
}))

function draw() {
  if (stage.value === 'opening' || stage.value === 'ready') return
  error.value = ''
  notice.value = ''
  try {
    const opening = openPack()
    result.value = opening
    isNew.value = counts.value.get(opening.cardId) === 1
    stage.value = 'opening'
    // Collection is already saved; closing during the animation cannot lose a card.
    timer = setTimeout(async () => {
      stage.value = 'ready'
      await nextTick()
      revealButton.value?.focus()
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '开包失败，请重试'
  }
}
async function reveal() {
  stage.value = 'revealed'
  await nextTick()
  resultHeading.value?.focus()
}
function showCollection() {
  selectedCardId.value = resultCard.value?.id || ''
  view.value = 'collection'
}
function inviteCompanion(cardId: string) {
  if (selectCompanion(cardId)) {
    notice.value = `${activeCompanion.value.name.split(' · ')[0]} 已来到首页，关闭抽屉就能见到。`
  }
}
onBeforeUnmount(() => { if (timer) clearTimeout(timer) })
</script>

<template>
  <dialog id="card-reward-drawer" ref="rewardDrawer" class="app-drawer drawer-lg overflow-hidden bg-[#faf9fd] p-0 text-slate-900 dark:bg-[#101421] dark:text-slate-100" aria-labelledby="card-reward-title" @close="handleClose" @cancel.prevent="emit('close')" @click="handleBackdrop">
    <div class="flex h-full min-h-0 flex-col">
      <header class="drawer-header flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-5 py-4 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <div><p class="mb-1 text-[10px] font-semibold tracking-[.2em] text-violet-500">A LITTLE ACTION, A LITTLE MAGIC</p><h2 id="card-reward-title" class="flex items-center gap-2 text-lg font-bold"><Sparkles class="h-5 w-5 text-violet-500" />成长收藏</h2></div>
        <button id="card-reward-close" type="button" autofocus class="drawer-close" aria-label="关闭成长收藏" @click="emit('close')"><X class="h-5 w-5" /></button>
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <p class="text-sm leading-6 text-slate-500 dark:text-slate-400">每次打卡，遇见一位小伙伴。把喜欢的角色邀请到首页吧。</p>
        <div class="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
          <div class="reward-stat"><p>可抽次数</p><strong>{{ state.packs }}<span>次</span></strong></div>
          <div class="reward-stat"><p>已开卡包</p><strong>{{ state.openings.length }}<span>包</span></strong></div>
          <div class="reward-stat"><p>图鉴收集</p><strong>{{ collected }}<span>/ {{ demoCards.length }}</span></strong></div>
        </div>
        <div class="mt-5 flex gap-1 rounded-xl bg-slate-200/60 p-1 dark:bg-slate-800" role="group" aria-label="收藏中心视图">
          <button id="reward-tab-packs" type="button" class="reward-tab" :class="{ active: view === 'packs' }" :aria-pressed="view === 'packs'" @click="view = 'packs'"><Gift class="h-4 w-4" />开启卡包</button>
          <button id="reward-tab-collection" type="button" class="reward-tab" :class="{ active: view === 'collection' }" :aria-pressed="view === 'collection'" @click="view = 'collection'"><Layers class="h-4 w-4" />伙伴图鉴</button>
        </div>
        <p v-if="storageError" role="status" class="mt-3 text-xs leading-5 text-amber-700 dark:text-amber-300">{{ storageError }}</p>
        <p v-if="error" role="alert" class="mt-3 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>
        <p v-if="notice" role="status" class="mt-3 rounded-lg bg-violet-100 px-3 py-2 text-xs leading-5 text-violet-700 dark:bg-violet-950 dark:text-violet-200">{{ notice }}</p>
        <p class="sr-only" role="status" aria-live="polite">{{ stage === 'opening' ? '正在开启卡包，伙伴已加入收藏。' : stage === 'ready' ? '伙伴已准备好，点击揭晓。' : '' }}</p>

        <div v-if="view === 'packs'" class="mt-5 space-y-5">
          <section class="opening-stage relative flex min-h-[410px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-violet-100 px-4 py-7 text-center dark:border-violet-900/40" aria-label="卡包开启">
            <template v-if="stage === 'idle' || stage === 'opening'">
              <div class="demo-pack" :class="{ 'pack-opening': stage === 'opening' }" aria-hidden="true"><div class="pack-seal">KEEPDO · VOL. 01</div><div class="pack-emblem"><Heart :stroke-width="1" /></div><p class="pack-name">伙伴来信</p><p class="pack-subtitle">YOUR LITTLE COMPANION</p><div class="pack-bottom">1 FRIEND · 5 RARITIES</div></div>
              <h3 class="mt-6 text-base font-bold">{{ stage === 'opening' ? '新朋友，正在靠近…' : '伙伴来信 · 普通卡包' }}</h3>
              <p class="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{{ stage === 'opening' ? '你的新伙伴已妥善收好' : '每包 1 位像素伙伴，森林与星空的来信，等你拆开。' }}</p>
            </template>
            <template v-else-if="stage === 'ready'">
              <button id="reward-reveal" ref="revealButton" type="button" class="reveal-back rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500" aria-label="揭晓获得的卡牌" @click="reveal"><Sparkles class="h-16 w-16" :stroke-width="1" /><span>点击揭晓</span></button>
              <p class="mt-5 text-xs text-slate-500 dark:text-slate-400">一份属于你的收藏，等待翻开。</p>
            </template>
            <template v-else-if="resultCard">
              <div class="reveal-card w-44 sm:w-48" :class="{ 'rare-reveal': ['SSR', 'UR'].includes(resultCard.rarity) }"><RewardCard :card="resultCard" :count="counts.get(resultCard.id)" /></div>
              <h3 ref="resultHeading" tabindex="-1" class="mt-5 flex items-center gap-2 rounded text-sm font-bold text-violet-700 focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-violet-300"><Check class="h-4 w-4" />{{ isNew ? '新发现！已加入你的图鉴' : `再次相遇 · 已拥有 ${counts.get(resultCard.id)} 张` }}</h3>
              <p class="mt-2 max-w-xs text-xs leading-6 text-slate-500 dark:text-slate-400">{{ resultCard.description }}</p>
            </template>
          </section>

          <div class="flex flex-wrap items-center justify-center gap-3">
            <button v-if="stage === 'idle' || stage === 'revealed'" id="reward-open-pack" type="button" :disabled="state.packs < 1" class="reward-primary" @click="draw"><Sparkles class="h-4 w-4" />{{ state.packs < 1 ? '打卡后再来开启' : stage === 'revealed' ? '再开一包' : '开启卡包' }}<span v-if="state.packs > 0" class="opacity-70">· 消耗 1 次机会</span></button>
            <button v-if="stage === 'opening'" type="button" disabled class="reward-primary opacity-60">正在开启…</button>
            <button v-if="stage === 'revealed'" id="reward-view-card" type="button" class="reward-secondary" @click="showCollection">查看图鉴<ArrowRight class="h-4 w-4" /></button>
            <button v-if="stage === 'revealed' && resultCard" id="reward-invite-result" type="button" class="reward-secondary" @click="inviteCompanion(resultCard!.id)"><Heart class="h-4 w-4" />{{ activeCompanion.id === resultCard.id ? '正在首页陪伴' : '邀请到首页' }}</button>
          </div>

          <details class="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
            <summary class="cursor-pointer font-medium text-slate-600 focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-slate-300">卡池与概率 · {{ demoCards.length }} 张卡牌</summary>
            <p class="mt-3 leading-6 text-slate-500 dark:text-slate-400">先抽稀有度，再在该稀有度内等概率抽取。每次独立抽取，当前无保底；重复卡保留副本。</p>
            <div class="mt-3 grid grid-cols-5 gap-1"><div v-for="rarity in rarityRules" :key="rarity.id" class="rounded-lg bg-slate-50 px-1 py-2 text-center dark:bg-slate-800"><p class="font-bold" :style="{ color: rarity.color }">{{ rarity.id }}</p><p class="mt-1 text-slate-500 dark:text-slate-400">{{ rarity.weight }}%</p></div></div>
          </details>

          <section v-if="recentOpenings.length" aria-label="最近获得">
            <h3 class="mb-3 text-xs font-semibold text-slate-500 dark:text-slate-400">最近相遇</h3>
            <div class="space-y-2"><button v-for="opening in recentOpenings" :key="opening.id" type="button" class="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs hover:border-violet-300 focus-visible:outline-2 focus-visible:outline-violet-500 dark:border-slate-800 dark:bg-slate-900" @click="selectedCardId = opening.card.id; view = 'collection'"><span><span class="mr-2 font-bold" :style="{ color: rarityRules.find(r => r.id === opening.card.rarity)?.color }">{{ opening.card.rarity }}</span>{{ opening.card.name }}</span><span class="text-[10px] text-slate-400">{{ new Date(opening.openedAt).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }}</span></button></div>
          </section>
        </div>

        <section v-else class="mt-5 space-y-5" aria-label="卡牌图鉴">
          <div><div class="flex justify-between text-xs text-slate-500 dark:text-slate-400"><span>每一张，都是行动的纪念</span><span>{{ Math.round(collected / demoCards.length * 100) }}%</span></div><div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-label="图鉴完成度" :aria-valuenow="collected" :aria-valuemax="demoCards.length" :aria-valuemin="0"><div class="h-full rounded-full bg-violet-500" :style="{ width: `${collected / demoCards.length * 100}%` }" /></div></div>
          <div class="grid grid-cols-3 gap-2">
            <label class="filter-label">收藏状态<select v-model="statusFilter"><option value="all">全部卡牌</option><option value="owned">已收藏</option><option value="locked">未解锁</option></select></label>
            <label class="filter-label">稀有度<select v-model="rarityFilter"><option value="">全部稀有度</option><option v-for="rarity in rarityRules" :key="rarity.id" :value="rarity.id">{{ rarity.id }} · {{ rarity.name }}</option></select></label>
            <label class="filter-label">主题<select v-model="themeFilter"><option value="">全部主题</option><option v-for="theme in themes" :key="theme">{{ theme }}</option></select></label>
          </div>
          <div v-if="selectedCard" class="flex items-center gap-4 rounded-xl border border-violet-200 bg-white p-4 dark:border-violet-900 dark:bg-slate-900" aria-label="卡牌详情">
            <div class="w-24 shrink-0"><RewardCard :card="selectedCard" :locked="!counts.has(selectedCard.id)" :count="counts.get(selectedCard.id)" /></div>
            <div class="min-w-0 flex-1"><h3 class="text-sm font-bold">{{ selectedCard.name }} <span class="text-xs text-violet-500">{{ selectedCard.rarity }}</span></h3><p class="mt-1 text-[10px] text-slate-400">{{ selectedCard.theme }} · {{ counts.has(selectedCard.id) ? `已收藏 ${counts.get(selectedCard.id)} 张` : selectedCard.id === 'forest-01' ? '免费初始伙伴' : '尚未解锁' }}</p><p class="mt-3 text-xs leading-6 text-slate-500 dark:text-slate-400">{{ selectedCard.description }}</p><button v-if="counts.has(selectedCard.id) || selectedCard.id === 'forest-01'" id="reward-invite-companion" type="button" class="reward-secondary mt-3" @click="inviteCompanion(selectedCard!.id)"><Heart class="h-4 w-4" />{{ activeCompanion.id === selectedCard.id ? '正在首页陪伴' : '邀请到首页' }}</button><p v-else class="mt-2 text-[10px] text-slate-400">抽到这位伙伴，就可以邀请到首页。</p></div>
            <button type="button" class="drawer-close self-start" aria-label="收起卡牌详情" @click="selectedCardId = ''"><X class="h-4 w-4" /></button>
          </div>
          <div v-if="cards.length" class="grid grid-cols-2 gap-4 sm:grid-cols-3"><button v-for="card in cards" :key="card.id" type="button" class="rounded-2xl transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500 motion-reduce:transform-none motion-reduce:transition-none" :aria-label="`查看${card.name}详情`" :aria-pressed="selectedCardId === card.id" @click="selectedCardId = card.id"><RewardCard :card="card" :locked="!counts.has(card.id)" :count="counts.get(card.id)" /></button></div>
          <p v-else class="py-12 text-center text-sm text-slate-500 dark:text-slate-400">{{ statusFilter === 'owned' ? '还没有遇见，去开启你的第一包吧。' : '当前筛选下还没有卡牌。' }}</p>
        </section>
      </div>

      <footer class="drawer-footer flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <p class="text-[10px] leading-5 text-slate-500 dark:text-slate-400">当天有效打卡保存成功后，每条行动获得 1 次抽卡机会。<br>收藏保存在本机，暂不随账号同步或备份。</p>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
@reference "../../style.css";
.reward-stat { @apply rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-900; }.reward-stat p { @apply text-[10px] text-slate-500 dark:text-slate-400; }.reward-stat strong { @apply mt-2 block text-2xl font-semibold text-slate-800 dark:text-slate-100; }.reward-stat strong span { @apply ml-1 text-xs font-normal text-slate-400; }
.reward-tab { @apply inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-slate-500 focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-slate-400; }.reward-tab.active { @apply bg-white text-violet-700 shadow-sm dark:bg-slate-700 dark:text-violet-200; }
.reward-primary { @apply inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-xs font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700; }
.reward-secondary { @apply inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-violet-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800; }
.filter-label { @apply flex min-w-0 flex-col gap-1.5 text-[10px] text-slate-500 dark:text-slate-400; }.filter-label select { @apply min-h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 focus-visible:outline-2 focus-visible:outline-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200; }
.opening-stage { background: radial-gradient(ellipse at 50% 45%, rgb(139 92 246 / 12%), transparent 65%); }
.demo-pack { position: relative; display: flex; width: 154px; height: 226px; flex-direction: column; align-items: center; border: 1px solid #c4b5fd; border-radius: 7px; color: #ede9fe; background: repeating-linear-gradient(90deg, transparent 0 3px, rgb(255 255 255 / 4%) 3px 4px), linear-gradient(135deg, #4c1d95, #312e81 60%, #5b21b6); box-shadow: 0 20px 45px -15px rgb(91 33 182 / 60%), inset 0 0 0 5px rgb(255 255 255 / 6%); transform: rotate(-7deg); }
.demo-pack::before, .demo-pack::after { content: ''; position: absolute; left: 0; right: 0; height: 9px; background: repeating-linear-gradient(90deg, #c4b5fd55 0 2px, transparent 2px 4px); }.demo-pack::before { top: 0; border-bottom: 1px solid #c4b5fd55; }.demo-pack::after { bottom: 0; border-top: 1px solid #c4b5fd55; }
.pack-seal { margin-top: 24px; font-size: 7px; letter-spacing: 3px; opacity: .65; }.pack-emblem { display: grid; place-items: center; width: 86px; height: 86px; margin-top: 18px; border: 1px solid #c4b5fd66; border-radius: 50%; box-shadow: 0 0 0 7px #c4b5fd0a, 0 0 0 8px #c4b5fd33; }.pack-emblem svg { width: 45px; height: 45px; }.pack-name { margin-top: 17px; font-size: 16px; letter-spacing: 6px; padding-left: 6px; }.pack-subtitle { margin-top: 5px; font-size: 5px; letter-spacing: 2px; opacity: .6; }.pack-bottom { margin-top: 15px; font-size: 5px; letter-spacing: 2px; opacity: .6; }
.reveal-back { display: flex; width: 192px; aspect-ratio: 2 / 3; flex-direction: column; align-items: center; justify-content: center; gap: 26px; border: 1px solid #c4b5fd; color: #ddd6fe; background: repeating-linear-gradient(45deg, #ffffff08 0 1px, transparent 1px 12px), linear-gradient(135deg, #4c1d95, #1e1b4b); box-shadow: inset 0 0 0 8px #ffffff0a, 0 12px 40px -15px #8b5cf6; }.reveal-back span { font-size: 11px; letter-spacing: 5px; }
@media (prefers-reduced-motion: no-preference) {
  .pack-opening { animation: pack-shake .85s ease-in-out forwards; }.reveal-card { animation: card-reveal .6s cubic-bezier(.16,1,.3,1); }.rare-reveal { filter: drop-shadow(0 0 22px #fbbf2455); }.reveal-back { animation: card-arrive .5s ease-out; }
  @keyframes pack-shake { 0% { transform: rotate(-7deg); } 25% { transform: rotate(6deg) scale(1.04); } 50% { transform: rotate(-9deg) scale(1.07); } 75% { transform: rotate(3deg) scale(1.1); opacity: 1; } 100% { transform: translateY(-16px) scale(1.15); opacity: 0; } }
  @keyframes card-reveal { from { transform: perspective(800px) rotateY(-80deg) scale(.9); opacity: 0; } to { transform: perspective(800px) rotateY(0) scale(1); opacity: 1; } }
  @keyframes card-arrive { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
}
</style>
