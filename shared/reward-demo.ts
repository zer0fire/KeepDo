import { z } from 'zod'
import type { AppData } from '../src/types/index.ts'
import { companionStateSchema } from './companion.ts'

// Demo configuration: replace this pool with real card data when the service is ready.
export const rewardDemoRules = { packsPerAction: 1 }
export const rarityRules = [
  { id: 'N', name: '普通', weight: 60, color: '#64748b' },
  { id: 'R', name: '稀有', weight: 25, color: '#0284c7' },
  { id: 'SR', name: '超稀有', weight: 10, color: '#8b5cf6' },
  { id: 'SSR', name: '珍稀', weight: 4, color: '#d97706' },
  { id: 'UR', name: '传说', weight: 1, color: '#e11d48' },
] as const
export type CardRarity = typeof rarityRules[number]['id']
export type CompanionLook = {
  hair: string
  outfit: string
  eyes: string
  hairstyle: 'bob' | 'twintails' | 'long'
  accessory: 'leaf' | 'star' | 'flower' | 'moon' | 'crown'
  greeting: string
}
export type DemoCard = {
  id: string
  name: string
  theme: string
  rarity: CardRarity
  description: string
  motif: 'sprout' | 'tree' | 'flower' | 'moon' | 'orbit'
  colors: [string, string]
  imageUrl?: string
  companion: CompanionLook
}

export const demoCards: DemoCard[] = [
  { id: 'forest-01', name: '芽芽 · 森林见习生', theme: '森林小伙伴', rarity: 'N', motif: 'sprout', colors: ['#052e2b', '#34d399'], description: '口袋里总装着种子的小小园丁，最喜欢陪你完成第一件小事。', companion: { hair: '#785747', outfit: '#79bb91', eyes: '#477862', hairstyle: 'bob', accessory: 'leaf', greeting: '今天也一起慢慢长大吧！' } },
  { id: 'space-01', name: '小眠 · 月光信使', theme: '星空小伙伴', rarity: 'N', motif: 'moon', colors: ['#172554', '#93c5fd'], description: '抱着月亮来送信的女孩，想把每一个晚安都认真交到你手里。', companion: { hair: '#8499c4', outfit: '#a6baf1', eyes: '#6477ac', hairstyle: 'bob', accessory: 'moon', greeting: '不着急，我会一直陪着你。' } },
  { id: 'forest-02', name: '铃铃 · 林间巡游', theme: '森林小伙伴', rarity: 'R', motif: 'tree', colors: ['#064e3b', '#a3e635'], description: '扎着双马尾的森林向导，走到哪里都带着轻轻的铃声。', companion: { hair: '#86543e', outfit: '#a6bc65', eyes: '#63803b', hairstyle: 'twintails', accessory: 'leaf', greeting: '准备好了吗？一起出发！' } },
  { id: 'space-02', name: '星柚 · 轨道旅人', theme: '星空小伙伴', rarity: 'R', motif: 'orbit', colors: ['#164e63', '#67e8f9'], description: '收集星尘的旅行家，随身小包里装着尚未抵达的远方。', companion: { hair: '#4c8495', outfit: '#72c7d1', eyes: '#2e7b93', hairstyle: 'twintails', accessory: 'star', greeting: '又离梦想的星球近了一点！' } },
  { id: 'forest-03', name: '花栗 · 萤火花匠', theme: '森林小伙伴', rarity: 'SR', motif: 'flower', colors: ['#3b0764', '#e879f9'], description: '把花瓣编进头发的女孩，相信每一次努力都会悄悄开花。', companion: { hair: '#b579a1', outfit: '#d99bc8', eyes: '#955b8e', hairstyle: 'long', accessory: 'flower', greeting: '你的小小努力，开花啦！' } },
  { id: 'space-03', name: '紫夜 · 新月魔法师', theme: '星空小伙伴', rarity: 'SR', motif: 'moon', colors: ['#2e1065', '#c4b5fd'], description: '会把疲惫变成小星星的魔法学徒，最拿手的是鼓励魔法。', companion: { hair: '#8974b5', outfit: '#b39bdf', eyes: '#7d5bab', hairstyle: 'long', accessory: 'moon', greeting: '给认真的你，施一个好运魔法。' } },
  { id: 'forest-04', name: '琥珀 · 晨曦守护者', theme: '森林小伙伴', rarity: 'SSR', motif: 'tree', colors: ['#451a03', '#fcd34d'], description: '带着晨光走来的守护者，愿意陪你等每一个新的开始。', companion: { hair: '#cc9450', outfit: '#e9bd6c', eyes: '#a66c32', hairstyle: 'long', accessory: 'crown', greeting: '今天的你，也在闪闪发光。' } },
  { id: 'space-04', name: '暖星 · 恒星领航员', theme: '星空小伙伴', rarity: 'SSR', motif: 'orbit', colors: ['#7c2d12', '#fde68a'], description: '来自暖色星系的领航员，总能在迷路时找到前进的方向。', companion: { hair: '#d77961', outfit: '#e9a07d', eyes: '#a85b42', hairstyle: 'twintails', accessory: 'star', greeting: '你的每一步，我都有看到哦！' } },
  { id: 'forest-05', name: '绯樱 · 永昼花仙', theme: '森林小伙伴', rarity: 'UR', motif: 'flower', colors: ['#4c0519', '#fda4af'], description: '从永不凋谢的花园而来，把一整个春天藏进你的日常。', companion: { hair: '#e8a9bd', outfit: '#e5a1b8', eyes: '#b45880', hairstyle: 'long', accessory: 'flower', greeting: '谢谢你，让我遇见这么努力的你。' } },
  { id: 'space-05', name: '弥弥 · 星海梦旅人', theme: '星空小伙伴', rarity: 'UR', motif: 'orbit', colors: ['#312e81', '#f9a8d4'], description: '披着星光的小小梦旅人，要和你一起收藏生活里的所有惊喜。', companion: { hair: '#d1c1ee', outfit: '#b5a0dc', eyes: '#8d6bbc', hairstyle: 'twintails', accessory: 'crown', greeting: '把今天的美好，也收进星海里吧。' } },
]

const openingSchema = z.object({
  id: z.string().min(1), cardId: z.string().min(1), openedAt: z.number().int().nonnegative(),
})
export const rewardDemoStateSchema = z.object({
  version: z.literal(1),
  packs: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  rewardedActions: z.array(z.string()).max(100_000),
  openings: z.array(openingSchema).max(10_000),
  companion: companionStateSchema.default(() => companionStateSchema.parse({})),
})
export type RewardDemoState = z.infer<typeof rewardDemoStateSchema>
export type DemoOpening = z.infer<typeof openingSchema>

export function createRewardDemoState(): RewardDemoState {
  return { version: 1, packs: 0, rewardedActions: [], openings: [], companion: companionStateSchema.parse({}) }
}

export function earnDemoRewards(state: RewardDemoState, actionIds: string[]): RewardDemoState {
  const seen = new Set(state.rewardedActions)
  let count = 0
  for (const id of actionIds) {
    if (seen.has(id)) continue
    seen.add(id)
    count++
  }
  return { ...state, packs: state.packs + count * rewardDemoRules.packsPerAction, rewardedActions: [...seen] }
}

// Only today's explicit completions count; notes and derived goal progress do not.
export function completedDemoActionIds(data: Pick<AppData, 'goals' | 'habits' | 'todos'>, today: string): string[] {
  return [
    ...data.todos.filter(item => item.completed && item.date === today).map(item => `todo:${item.id}`),
    ...data.habits.filter(item => (item.records[today] || 0) >= item.targetPerDay).map(item => `habit:${item.id}:${today}`),
    ...data.goals.filter(item => item.checkIns?.[today]).map(item => `goal:${item.id}:${today}`),
  ]
}

// Local demo only. Production draws must run on the server with atomic inventory writes.
export function drawDemoCard(random: () => number = Math.random): DemoCard {
  function sample() {
    const value = random()
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('随机数超出范围')
    return value
  }
  const total = rarityRules.reduce((sum, rarity) => sum + rarity.weight, 0)
  const roll = sample() * total
  let boundary = 0
  const rarity = rarityRules.find(rule => { boundary += rule.weight; return roll < boundary })!
  const pool = demoCards.filter(card => card.rarity === rarity.id)
  if (!pool.length) throw new Error('该稀有度还没有卡牌')
  return pool[Math.floor(sample() * pool.length)]!
}

export function openDemoPack(state: RewardDemoState, openingId: string, now: number, random?: () => number): RewardDemoState {
  if (state.openings.some(item => item.id === openingId)) return state
  if (state.packs < 1) throw new Error('抽卡机会已用完，完成一次打卡再来吧')
  if (state.openings.length >= 10_000) throw new Error('收藏已满')
  const card = drawDemoCard(random)
  return {
    ...state, packs: state.packs - 1,
    openings: [...state.openings, { id: openingId, cardId: card.id, openedAt: now }],
  }
}
