import type { Timestamp } from './common'

export type APITokenScope = 'read' | 'read_write'

export interface APIToken {
  id: string
  name: string
  prefix: string
  scope: APITokenScope
  expires_at: Timestamp | null
  last_used_at: Timestamp | null
  revoked_at: Timestamp | null
  created_at: Timestamp
}

export interface CreateAPITokenInput {
  name: string
  scope: APITokenScope
  expires_in_days?: number | null
}

export interface CreateAPITokenResponse {
  token: APIToken
  plain_token: string
}
