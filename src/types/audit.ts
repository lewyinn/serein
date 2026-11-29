import type { DateString, PageQuery, Timestamp } from './common'

export interface AuditLog {
  id: string
  user_id?: string | null
  action: string
  entity: string
  entity_id?: string
  diff?: Record<string, unknown> | null
  ip?: string
  created_at: Timestamp
}

export interface AuditLogFilters extends PageQuery {
  entity?: string
  action?: string
  from?: DateString
  to?: DateString
}
