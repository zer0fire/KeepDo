import { z } from 'zod'

export const COMPANION_HISTORY_LIMIT = 12
export const COMPANION_MESSAGE_LIMIT = 1000
export const companionChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(2000),
}).strict()
export type CompanionChatMessage = z.infer<typeof companionChatMessageSchema>

export const companionChatInputSchema = z.object({
  cardId: z.string().min(1).max(80),
  message: z.string().trim().min(1).max(COMPANION_MESSAGE_LIMIT),
  history: z.array(companionChatMessageSchema).max(COMPANION_HISTORY_LIMIT).default([]),
}).strict().superRefine(({ history }, context) => {
  if (history.length % 2 !== 0 || history.some((message, index) => message.role !== (index % 2 === 0 ? 'user' : 'assistant'))) {
    context.addIssue({ code: 'custom', message: '历史消息必须由完整的用户和伙伴对话组成', path: ['history'] })
  }
})
export type CompanionChatInput = z.infer<typeof companionChatInputSchema>
export const companionChatResponseSchema = z.object({
  data: z.object({ reply: z.string().trim().min(1).max(2000) }),
})
export const companionAIStatusSchema = z.object({
  data: z.object({ enabled: z.boolean() }),
})
