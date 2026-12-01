import type { D1Database } from '@cloudflare/workers-types'

export interface Env {
  DB: D1Database
  ASSETS: { fetch(request: Request): Promise<Response> }
  GITHUB_BACKUP_SECRET?: string
  AI_API_KEY?: string
  AI_PROVIDER?: string
  AI_BASE_URL?: string
  AI_MODEL?: string
  AI_SYSTEM_PROMPT?: string
}
export interface User {
  id: string
  username: string
}
