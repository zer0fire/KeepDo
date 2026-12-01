<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import { ArrowUpRight, Layers, Sparkles } from '@lucide/vue'
import { useCardRewardDemo } from '../../composables/useCardRewardDemo'

const RewardDrawer = defineAsyncComponent(() => import('./CardRewardDrawer.vue'))
const { state, isDrawerOpen: isOpen, drawerView, activeCompanion, setCompanionHidden } = useCardRewardDemo()
</script>

<template>
  <section aria-label="打卡抽卡" class="relative overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-50 via-white to-indigo-50 p-5 dark:border-violet-900/60 dark:from-violet-950/35 dark:via-slate-900 dark:to-indigo-950/35">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <div class="flex h-14 w-11 -rotate-12 items-center justify-center rounded-lg border border-violet-300 bg-gradient-to-br from-violet-500 to-indigo-700 text-white shadow-lg shadow-violet-500/20" aria-hidden="true"><Sparkles class="h-6 w-6" /></div>
        <div><h2 class="text-sm font-bold text-slate-900 dark:text-white">每次行动，遇见一位小伙伴</h2><p class="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">打卡 +1 次抽卡 · 收集伙伴 · 邀请到首页陪伴</p><button v-if="state.companion.hidden" id="companion-restore" type="button" class="mt-1 min-h-8 rounded text-xs font-medium text-violet-600 underline focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-violet-300" @click="setCompanionHidden(false)">唤回 {{ activeCompanion.name.split(' · ')[0] }}</button></div>
      </div>
      <button id="today-card-rewards" type="button" aria-haspopup="dialog" aria-controls="card-reward-drawer" class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500" @click="drawerView = state.packs ? 'packs' : 'collection'; isOpen = true"><Layers class="h-4 w-4" />{{ state.packs ? `去抽卡 · ${state.packs} 次机会` : '查看我的收藏' }}<ArrowUpRight class="h-4 w-4" /></button>
    </div>
  </section>
  <RewardDrawer v-if="isOpen" @close="isOpen = false" />
</template>
