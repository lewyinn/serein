import type { DateString, Money, Scope, Timestamp } from './common'
import type { TransactionFormValues, TransactionKind, TransferPurpose } from './transaction'

export type ScheduleMode = 'auto' | 'confirm'

export interface Schedule {
  id: string
  name: string
  kind: TransactionKind
  scope?: Scope | null
  account_id: string
  account_name: string
  to_account_id?: string | null
  to_account_name: string
  category_id?: string | null
  category_name: string
  amount: Money
  transfer_fee: Money
  description: string
  business_id?: string | null
  /** Read-only, dari tabel bisnis. */
  business_name?: string | null
  rrule: string
  rule_text: string
  starts_on: DateString
  ends_on?: DateString | null
  max_count?: number | null
  last_day_fallback: boolean
  mode: ScheduleMode
  next_occurrence?: DateString | null
  last_generated_date?: DateString | null
  active: boolean
  generated_count: number
  contact_id?: string | null
  transfer_purpose?: TransferPurpose
  created_at: Timestamp
  updated_at: Timestamp
}

export interface ScheduleInput {
  name: string
  kind: TransactionKind
  scope?: Scope
  account_id: string
  to_account_id?: string
  category_id?: string
  amount: Money
  transfer_fee?: Money
  description?: string
  business_id?: string | null
  rrule: string
  starts_on: DateString
  ends_on?: DateString
  max_count?: number
  last_day_fallback?: boolean
  mode: ScheduleMode
  /** Kosong ("") pada patch melepas kontak. */
  contact_id?: string | null
  transfer_purpose?: TransferPurpose
}

export interface SchedulePatch extends Partial<ScheduleInput> {
  active?: boolean
  clear_ends_on?: boolean
  clear_max_count?: boolean
}

export interface ScheduleOccurrences {
  dates: DateString[]
  rule_text: string
}

export interface OccurrencePreviewQuery {
  rrule: string
  starts_on: DateString
  ends_on?: DateString
  max_count?: number
  last_day_fallback?: boolean
  limit?: number
}

export type ScheduleEndType = 'never' | 'until' | 'count'

export interface ScheduleFormValues extends Omit<TransactionFormValues, 'occurredOn' | 'projectId'> {
  name: string
  startsOn: Date | null
  endType: ScheduleEndType
  endsOn: Date | null
  maxCount: number | null
  lastDayFallback: boolean
  mode: ScheduleMode
}
