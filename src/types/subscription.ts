// Langganan klien & platform, mengikuti backend/model/dto/subscription_dto.go.

import type { DateString, Money, Timestamp } from './common'

/** income = langganan klien/retainer, expense = langganan platform/vendor (Vercel, AWS, Figma). */
export type SubscriptionDirection = 'income' | 'expense'

export type IncomeBillingMode = 'manual_collect' | 'auto_post' | 'auto_invoice'
export type ExpenseBillingMode = 'confirm' | 'auto_post'
export type BillingMode = IncomeBillingMode | ExpenseBillingMode

/** Status periode yang dicatat manual atau dihitung dari tanggal. */
export type BillStatus = 'paid' | 'skipped' | 'overdue' | 'due_today' | 'upcoming'
/** `invoiced`: periode ditagih lewat draft invoice otomatis (auto_invoice). */
export type SubscriptionBillStatus = BillStatus | 'invoiced'

export interface Subscription {
  id: string
  /** Nama klien (income) atau vendor/platform (expense). */
  client_name: string
  name: string
  business_id: string | null
  /** Read-only, dari tabel bisnis. */
  business_name: string | null
  project_id: string | null
  account_id: string
  account_name: string
  category_id: string | null
  category_name: string
  amount: Money
  rrule: string
  rule_text: string
  starts_on: DateString
  ends_on: DateString | null
  last_day_fallback: boolean
  remind_days_before: number
  active: boolean
  notes: string
  next_due_on: DateString | null
  unpaid_count: number
  unpaid_amount: Money
  paid_total: Money
  direction: SubscriptionDirection
  billing_mode: BillingMode
  contact_id: string | null
  /** Nominal setara per bulan (untuk MRR/burn rate). */
  monthly_amount: Money
  created_at: Timestamp
}

export interface SubscriptionInput {
  client_name: string
  name: string
  business_id: string
  project_id?: string | null
  account_id: string
  category_id?: string | null
  amount: Money
  rrule: string
  starts_on: DateString
  ends_on?: DateString | null
  last_day_fallback: boolean
  remind_days_before: number
  active?: boolean
  notes: string
  direction: SubscriptionDirection
  billing_mode: BillingMode
  contact_id?: string | null
}

export interface SubscriptionBill {
  subscription_id: string
  client_name: string
  name: string
  business_id?: string | null
  business_name?: string | null
  due_on: DateString
  amount: Money
  status: SubscriptionBillStatus
  days_until_due: number
  remind: boolean
  paid_on: DateString | null
  transaction_id: string | null
  invoice_id: string | null
  direction: SubscriptionDirection
}

export interface SubscriptionPayInput {
  paid_on?: DateString
  account_id?: string
  amount?: Money
}

/** Arus kas rutin workspace aktif, dalam nilai per bulan. */
export interface SubscriptionSummary {
  mrr: Money
  monthly_burn_rate: Money
  net_recurring_cashflow: Money
  active_income: number
  active_expense: number
}
