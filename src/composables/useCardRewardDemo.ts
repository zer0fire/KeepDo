import { computed, inject, onBeforeUnmount, provide, ref, watch } from 'vue'
import type { InjectionKey } from 'vue'
import { useKeepDoStore } from '../stores/keepdo'
import { completedDemoActionIds, createRewardDemoState, demoCards, earnDemoRewards, openDemoPack, rewardDemoStateSchema } from '../../shared/reward-demo'
import { canSelectCompanion, careForCompanion } from '../../shared/companion'
import type { CompanionPosition } from '../../shared/companion'
import { getTodayString } from '../utils/date'

function createCardRewardDemo(accountId: string) {
  const store = useKeepDoStore()
  const storageKey = `keepdo_card_reward_demo_v1:${accountId}`
  const state = ref(createRewardDemoState())
  const storageError = ref('')
  const isDrawerOpen = ref(false)
  const drawerView = ref<'packs' | 'collection'>('packs')
  const reaction = ref({ sequence: 0, kind: 'greeting', message: '' })
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) state.value = rewardDemoStateSchema.parse(JSON.parse(raw))
  } catch {
    storageError.value = '本机收藏无法读取，当前从空收藏开始。'
  }
  const activeCompanion = computed(() => {
    const selected = state.value.companion.selectedCardId
    const available = canSelectCompanion(selected, demoCards.map(card => card.id), state.value.openings.map(item => item.cardId))
    return demoCards.find(card => card.id === (available ? selected : 'forest-01'))!
  })

  function react(kind: string, message: string) {
    reaction.value = { sequence: reaction.value.sequence + 1, kind, message }
  }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.value))
      storageError.value = ''
    } catch {
      storageError.value = '本机存储不可用，本次收藏仅在当前页面保留。'
    }
  }

  let baselineRevision = store.backupRestoreRevision
  watch(() => ({
    ready: store.isReady && !store.isLoading && !store.isRestoring && !store.hasUnsavedChanges,
    revision: store.backupRestoreRevision,
    ids: completedDemoActionIds(store, getTodayString()),
  }), (current) => {
    if (!current.ready) return
    // A restored backup cannot grant another set of rewards for imported records.
    if (current.revision !== baselineRevision) {
      state.value = { ...state.value, rewardedActions: [...new Set([...state.value.rewardedActions, ...current.ids])] }
    } else {
      const previousCount = state.value.rewardedActions.length
      state.value = earnDemoRewards(state.value, current.ids)
      const earned = state.value.rewardedActions.length - previousCount
      if (earned > 0) {
        state.value.companion = careForCompanion(state.value.companion, 'check-in', getTodayString())
        react('celebrate', `打卡成功！又获得 ${earned} 次抽卡机会，一起变得更棒吧！`)
      }
    }
    baselineRevision = current.revision
    persist()
  }, { immediate: true })

  // Reconcile other tabs before the next local interaction.
  function refreshStorage(event: StorageEvent) {
    if (event.key !== storageKey || !event.newValue) return
    try { state.value = rewardDemoStateSchema.parse(JSON.parse(event.newValue)) } catch { /* Keep the current valid demo state. */ }
  }
  window.addEventListener('storage', refreshStorage)
  onBeforeUnmount(() => window.removeEventListener('storage', refreshStorage))

  return {
    state, storageError, isDrawerOpen, drawerView, activeCompanion, reaction,
    selectCompanion(cardId: string) {
      if (!canSelectCompanion(cardId, demoCards.map(card => card.id), state.value.openings.map(item => item.cardId))) return false
      state.value.companion = { ...state.value.companion, selectedCardId: cardId, hidden: false }
      react('greeting', activeCompanion.value.companion.greeting)
      persist()
      return true
    },
    setCompanionHidden(hidden: boolean) {
      state.value.companion.hidden = hidden
      persist()
    },
    saveCompanionPosition(position: CompanionPosition) {
      state.value.companion.position = position
      persist()
    },
    care(action: 'feed' | 'pet') {
      const previous = state.value.companion
      const next = careForCompanion(previous, action, getTodayString())
      state.value.companion = next
      const message = action === 'feed'
        ? next === previous ? '今天的小饼干已经吃过啦，谢谢你！' : '啊呜！谢谢你的小饼干，亲密度 +5 ♡'
        : next === previous ? '嘿嘿，最喜欢和你待在一起了。' : '摸摸收到！今天的亲密度 +1 ♡'
      react('happy', message)
      persist()
    },
    openPack() {
      const next = openDemoPack(state.value, crypto.randomUUID(), Date.now())
      state.value = next
      persist()
      return next.openings.at(-1)!
    },
  }
}

const rewardDemoKey: InjectionKey<ReturnType<typeof createCardRewardDemo>> = Symbol('card-reward-demo')
export function provideCardRewardDemo(accountId: string) {
  const demo = createCardRewardDemo(accountId)
  provide(rewardDemoKey, demo)
  return demo
}
export function useCardRewardDemo() {
  const demo = inject(rewardDemoKey)
  if (!demo) throw new Error('成长收藏尚未初始化')
  return demo
}
