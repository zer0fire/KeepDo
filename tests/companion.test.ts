import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PetBehaviorMachine } from 'sprite-pet'
import { canSelectCompanion, careForCompanion, companionStateSchema, fitCompanionPosition } from '../shared/companion.ts'
import { createRewardDemoState, demoCards, rewardDemoStateSchema } from '../shared/reward-demo.ts'

test('旧版收藏数据可直接升级，保留抽卡次数和收藏，新增免费初始伙伴', () => {
  const legacy = { version: 1, packs: 2, rewardedActions: ['todo:1'], openings: [{ id: '1', cardId: 'forest-02', openedAt: 10 }] }
  const restored = rewardDemoStateSchema.parse(legacy)
  assert.equal(restored.packs, 2)
  assert.deepEqual(restored.openings, legacy.openings)
  assert.deepEqual(restored.rewardedActions, legacy.rewardedActions)
  assert.equal(restored.companion.selectedCardId, 'forest-01')
  assert.equal(restored.companion.hidden, false)
  assert.equal(restored.companion.position, null)
})

test('只有免费初始伙伴及已抽到的角色能设为首页陪伴', () => {
  const known = demoCards.map(card => card.id)
  assert.equal(canSelectCompanion('forest-01', known, []), true)
  assert.equal(canSelectCompanion('space-05', known, []), false)
  assert.equal(canSelectCompanion('space-05', known, ['space-05']), true)
  assert.equal(canSelectCompanion('unknown', known, ['unknown']), false)
  assert.equal(new Set(known).size, demoCards.length)
  assert.ok(demoCards.every(card => card.companion.greeting && card.companion.hair && card.companion.outfit))
})

test('喂食和摸摸每天每位伙伴仅加一次亲密度，次日恢复且不同伙伴独立', () => {
  const date = '2026-12-01'
  const initial = companionStateSchema.parse({})
  const fed = careForCompanion(initial, 'feed', date)
  assert.equal(fed.affection['forest-01'], 5)
  assert.equal(careForCompanion(fed, 'feed', date), fed)
  const petted = careForCompanion(fed, 'pet', date)
  assert.equal(petted.affection['forest-01'], 6)
  assert.equal(careForCompanion(petted, 'pet', date), petted)
  const nextDay = careForCompanion(petted, 'feed', '2026-12-02')
  assert.equal(nextDay.affection['forest-01'], 11)
  const another = careForCompanion({ ...nextDay, selectedCardId: 'space-01' }, 'feed', date)
  assert.equal(another.affection['space-01'], 5)
  assert.equal(another.affection['forest-01'], 11)
  assert.deepEqual(initial.affection, {})
})

test('有效打卡增加亲密度，亲密度最高 100，旧记录不会被原地修改', () => {
  const initial = companionStateSchema.parse({ affection: { 'forest-01': 99 } })
  const next = careForCompanion(initial, 'check-in', '2026-12-01')
  assert.equal(next.affection['forest-01'], 100)
  assert.equal(initial.affection['forest-01'], 99)
})

test('鼠标和键盘移动均被限制在视口内，缩屏与无效坐标能安全回到可见位置', () => {
  const screen = { width: 390, height: 844 }
  const pet = { width: 156, height: 320 }
  assert.deepEqual(fitCompanionPosition({ x: -100, y: 1000 }, screen, pet), { x: 0, y: 524 })
  assert.deepEqual(fitCompanionPosition({ x: 200, y: 400 }, screen, pet), { x: 200, y: 400 })
  assert.deepEqual(fitCompanionPosition({ x: Infinity, y: NaN }, screen, pet), { x: 0, y: 0 })
  assert.deepEqual(fitCompanionPosition({ x: 200, y: 400 }, { width: 100, height: 200 }, pet), { x: 0, y: 0 })
})

test('伙伴、亲密度、喂食日期与拖动位置保存后可完整恢复，非法位置被拒绝', () => {
  const state = createRewardDemoState()
  state.companion = {
    ...companionStateSchema.parse({}), selectedCardId: 'space-01', hidden: true,
    position: { x: .7, y: .6 }, affection: { 'space-01': 42 }, fedOn: { 'space-01': '2026-12-01' },
  }
  assert.deepEqual(rewardDemoStateSchema.parse(JSON.parse(JSON.stringify(state))), state)
  assert.equal(companionStateSchema.safeParse({ position: { x: 1.1, y: .5 } }).success, false)
  assert.equal(companionStateSchema.safeParse({ affection: { 'space-01': 101 } }).success, false)
})

test('sprite-pet 接入：拖动时维持拖动状态，放下后响应打卡庆祝，空闲进入睡眠', () => {
  const machine = new PetBehaviorMachine({ startedAt: 0, random: () => .5, config: { sleepAfterMs: 45_000, autonomousBehaviors: ['idle'] } })
  assert.equal(machine.snapshot.behavior, 'idle')
  assert.equal(machine.dispatch({ type: 'pointer-enter' }, 100).behavior, 'hover')
  machine.dispatch({ type: 'pointer-down' }, 200)
  assert.equal(machine.dispatch({ type: 'drag-start', facing: 'left' }, 210).behavior, 'drag')
  assert.equal(machine.tick(500).behavior, 'drag')
  machine.dispatch({ type: 'drag-end' }, 600)
  machine.dispatch({ type: 'pointer-up' }, 601)
  machine.dispatch({ type: 'pointer-leave' }, 610)
  assert.equal(machine.dispatch({ type: 'trigger', behavior: 'celebrate', durationMs: 1800 }, 700).behavior, 'celebrate')
  assert.equal(machine.tick(3000).behavior, 'idle')
  assert.equal(machine.tick(47_000).behavior, 'sleep')
  assert.equal(machine.dispatch({ type: 'pointer-enter' }, 48_000).behavior, 'hover')
})
