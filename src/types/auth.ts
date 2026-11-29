import type { Timestamp } from './common'

export type Permission =
  | 'finance.read'
  | 'finance.write'
  | 'invoice.read'
  | 'invoice.write'
  | 'settings.manage'
  | 'audit.read'

/** developer = pemilik (masuk lewat Google); user = akun demo. */
export type Role = 'developer' | 'user'

export type AuthStatus = 'unknown' | 'guest' | 'authenticated'

/** Cara masuk yang sedang dibuka server. */
export interface LoginOptions {
  google_enabled: boolean
  demo_enabled: boolean
  demo_row_limit: number
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  last_login_at?: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface Me {
  user: User
  permissions: Permission[]
  demo_row_limit: number
}

export interface AuthToken {
  token: string
  expires_at: Timestamp
  user?: User
}

export interface Session {
  id: string
  ip: string
  user_agent: string
  last_seen_at: Timestamp
  idle_expires_at: Timestamp
  absolute_expires_at: Timestamp
  created_at: Timestamp
  current: boolean
}

export interface UpdateMeInput {
  name?: string
}
