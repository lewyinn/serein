import type { DateString, Money, Scope, Timestamp } from './common'
import type { Transaction } from './transaction'

export type AccountType = 'bank' | 'cash' | 'ewallet' | 'credit_card' | 'other'

/** shared: semua workspace; personal: khusus pribadi; business: khusus bisnis (business_id null = semua bisnis). */
export type AccountUsageScope = 'shared' | 'personal' | 'business'

export interface Account {
  id: string
  name: string
  type: AccountType
  currency: string
  opening_balance: Money
  opening_date: DateString | null
  current_balance: Money
  color: string
  icon: string
  notes: string
  usage_scope?: AccountUsageScope
  business_id?: string | null
  archived_at?: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface AccountInput {
  name: string
  type: AccountType
  currency?: string
  opening_balance?: Money
  opening_date?: DateString
  color?: string
  icon?: string
  notes?: string
  usage_scope?: AccountUsageScope
  business_id?: string | null
}

export interface AccountPatch extends Partial<Omit<AccountInput, 'business_id'>> {
  archived?: boolean
  /** String kosong melepas akun dari bisnis tertentu (jadi "semua bisnis"). */
  business_id?: string
}

export interface ReconcileAccountInput {
  actual_balance: Money
  occurred_on?: DateString
  scope?: Scope
  notes?: string
}

export interface ReconcileAccountResponse {
  account: Account
  difference: Money
  transaction?: Transaction | null
}

export interface AccountForm {
  name: string
  type: AccountType
  openingBalance: number | null
  openingDate: Date | null
  color: string
  notes: string
  usageScope: AccountUsageScope
  businessId: string | null
}
