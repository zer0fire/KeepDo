import { test } from 'node:test'
import assert from 'node:assert/strict'
import { completedDemoActionIds, createRewardDemoState, demoCards, drawDemoCard, earnDemoRewards, openDemoPack, rarityRules, rewardDemoStateSchema } from '../shared/reward-demo.ts'
import type { AppData } from '../src/types/index.ts'

test('每次有效打卡立即奖励一次抽卡，不需要累计七天或 XP', () => {
  const initial = createRewardDemoState()
  assert.equal(initial.packs, 0)
  assert.throws(() => openDemoPack(initial, 'before-check-in', 0))
  const first = earnDemoRewards(initial, ['habit:h1:2026-12-01'])
  assert.equal(first.packs, 1)
  const repeated = earnDemoRewards(first, ['habit:h1:2026-12-01', 'habit:h1:2026-12-01'])
  assert.equal(repeated.packs, 1)
  const nextDay = earnDemoRewards(repeated, ['habit:h1:2026-12-02', 'todo:t1'])
  assert.equal(nextDay.packs, 3)
  assert.equal(earnDemoRewards(nextDay, []).packs, 3)
})

test('只有当天完成的待办、达标习惯及显式目标打卡参与奖励', () => {
  const date = '2026-12-01'
  const data: AppData = {
    categories: [],
    todos: [
      { id: 't1', title: '', completed: true, date, priority: 'low', createdAt: date },
      { id: 't2', title: '', completed: false, date, priority: 'low', createdAt: date },
      { id: 't3', title: '', completed: true, date: '2026-12-02', priority: 'low', createdAt: date },
    ],
    habits: [
      { id: 'h1', title: '', records: { [date]: 2 }, targetPerDay: 2, unit: '', color: '', createdAt: date },
      { id: 'h2', title: '', records: { [date]: 1 }, targetPerDay: 2, unit: '', color: '', createdAt: date },
    ],
    goals: [
      { id: 'g1', title: '', category: '', type: 'days', targetValue: 10, currentValue: 10, unit: '', milestones: [], color: '', createdAt: date },
      { id: 'g2', title: '', category: '', type: 'days', targetValue: 10, currentValue: 1, unit: '', milestones: [], checkIns: { [date]: true }, color: '', createdAt: date },
    ],
  }
  assert.deepEqual(completedDemoActionIds(data, date), ['todo:t1', `habit:h1:${date}`, `goal:g2:${date}`])
})

test('稀有度按配置权重选择，包括每一档概率边界', () => {
  assert.equal(rarityRules.reduce((sum, item) => sum + item.weight, 0), 100)
  for (const [value, rarity] of [[0, 'N'], [.599999, 'N'], [.6, 'R'], [.85, 'SR'], [.95, 'SSR'], [.99, 'UR'], [.999999, 'UR']] as const) {
    assert.equal(drawDemoCard(() => value).rarity, rarity)
  }
  for (const rule of rarityRules) assert.ok(demoCards.some(card => card.rarity === rule.id))
  for (const value of [-1, 1, NaN, Infinity]) assert.throws(() => drawDemoCard(() => value))
})

test('同一稀有度内可抽到不同卡牌', () => {
  let calls = 0
  const first = drawDemoCard(() => 0)
  const last = drawDemoCard(() => calls++ === 0 ? 0 : .999999)
  assert.equal(first.rarity, last.rarity)
  assert.notEqual(first.id, last.id)
})

test('开包扣次数与收藏一起更新，重复请求不发卡，无库存不能抽卡', () => {
  const initial = { ...createRewardDemoState(), packs: 1 }
  const opened = openDemoPack(initial, 'open-1', 100, () => 0)
  assert.equal(initial.packs, 1)
  assert.equal(opened.packs, 0)
  assert.equal(opened.openings.length, 1)
  assert.equal(opened.openings[0]?.cardId, demoCards[0]?.id)
  assert.equal(openDemoPack(opened, 'open-1', 200, () => .999), opened)
  assert.throws(() => openDemoPack(opened, 'open-2', 200))
  assert.throws(() => openDemoPack(initial, 'bad-random', 200, () => NaN))
  assert.equal(initial.packs, 1)
  assert.equal(initial.openings.length, 0)
})

test('重复卡保留副本，刷新后收藏与已奖励的打卡标识保持一致', () => {
  let state = earnDemoRewards(createRewardDemoState(), ['todo:t1', 'todo:t2'])
  state = openDemoPack(state, 'open-1', 100, () => 0)
  state = openDemoPack(state, 'open-2', 200, () => 0)
  const restored = rewardDemoStateSchema.parse(JSON.parse(JSON.stringify(state)))
  assert.equal(restored.openings.filter(item => item.cardId === demoCards[0]?.id).length, 2)
  assert.equal(earnDemoRewards(restored, ['todo:t1']).packs, restored.packs)
  assert.equal(rewardDemoStateSchema.safeParse({ ...state, packs: -1 }).success, false)
  assert.equal(rewardDemoStateSchema.safeParse({ ...state, version: 2 }).success, false)
})
