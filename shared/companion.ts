import { z } from 'zod'

export const companionStateSchema = z.object({
  selectedCardId: z.string().default('forest-01'),
  hidden: z.boolean().default(false),
  position: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).nullable().default(null),
  affection: z.record(z.string(), z.number().int().min(0).max(100)).default({}),
  fedOn: z.record(z.string(), z.string()).default({}),
  pettedOn: z.record(z.string(), z.string()).default({}),
})
export type CompanionState = z.infer<typeof companionStateSchema>
export type CompanionPosition = { x: number; y: number }

export function fitCompanionPosition(position: CompanionPosition, viewport: { width: number; height: number }, size: { width: number; height: number }): CompanionPosition {
  const maxX = Math.max(0, viewport.width - size.width)
  const maxY = Math.max(0, viewport.height - size.height)
  return {
    x: Math.min(maxX, Math.max(0, Number.isFinite(position.x) ? position.x : 0)),
    y: Math.min(maxY, Math.max(0, Number.isFinite(position.y) ? position.y : 0)),
  }
}

export function canSelectCompanion(cardId: string, knownCardIds: readonly string[], ownedCardIds: readonly string[]): boolean {
  return knownCardIds.includes(cardId) && (cardId === 'forest-01' || ownedCardIds.includes(cardId))
}

export function careForCompanion(state: CompanionState, action: 'feed' | 'pet' | 'check-in', today: string): CompanionState {
  const id = state.selectedCardId
  if (action === 'feed' && state.fedOn[id] === today) return state
  if (action === 'pet' && state.pettedOn[id] === today) return state
  const increase = action === 'feed' ? 5 : action === 'check-in' ? 2 : 1
  return {
    ...state,
    affection: { ...state.affection, [id]: Math.min(100, (state.affection[id] || 0) + increase) },
    fedOn: action === 'feed' ? { ...state.fedOn, [id]: today } : state.fedOn,
    pettedOn: action === 'pet' ? { ...state.pettedOn, [id]: today } : state.pettedOn,
  }
}
