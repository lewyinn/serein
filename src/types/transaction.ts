import type { DateString, Money, PageQuery, Scope, Timestamp } from './common'

export type TransactionKind = 'income' | 'expense' | 'transfer'
export type TransactionStatus = 'posted' | 'pending' | 'skipped'
/** Tujuan transfer: biasa, suntik modal pribadi ke bisnis, atau tarik prive dari bisnis. */
export type TransferPurpose = 'normal' | 'capital_injection' | 'owner_draw'

export interface Attachment {
  id: string
  owner_type: string
  owner_id?: string
  filename: string
  mime: string
  size_bytes: number
  has_thumbnail: boolean
  content_url: string
  thumbnail_url: string
  created_at: Timestamp
}

export interface Transaction {
  id: string
  kind: TransactionKind
  scope?: Scope | null
  status: TransactionStatus
  account_id: string
  account_name: string
  to_account_id?: string | null
  to_account_name: string | null
  category_id?: string | null
  category_name: string | null
  category_color: string | null
  category_icon: string | null
  amount: Money
  transfer_fee: Money
  occurred_on: DateString
  description: string
  business_id?: string | null
  /** Read-only, dari tabel bisnis. */
  business_name?: string | null
  project_id?: string | null
  contact_id?: string | null
  transfer_purpose?: TransferPurpose
  invoice_payment_id?: string | null
  schedule_id?: string | null
  occurrence_date?: DateString | null
  attachments?: Attachment[]
  created_at: Timestamp
  updated_at: Timestamp
}

export interface TransactionSummary {
  income_total: Money
  expense_total: Money
  net: Money
}

export interface TransactionFilters extends PageQuery {
  scope?: Scope
  kind?: TransactionKind
  status?: TransactionStatus
  account_id?: string
  category_id?: string
  project_id?: string
  contact_id?: string
  from?: DateString
  to?: DateString
  q?: string
  sort?: string
  /** Abaikan workspace aktif; dipakai halaman Akun karena akun dipakai bersama. */
  all_workspaces?: boolean
}

export interface TransactionInput {
  kind: TransactionKind
  scope?: Scope
  account_id: string
  to_account_id?: string
  category_id?: string
  amount: Money
  transfer_fee?: Money
  occurred_on: DateString
  description?: string
  business_id?: string | null
  project_id?: string
  contact_id?: string | null
  transfer_purpose?: TransferPurpose
}

export interface TransactionPatch extends Partial<Omit<TransactionInput, 'kind' | 'contact_id'>> {
  kind?: TransactionKind
  status?: 'posted' | 'skipped'
  /** String kosong melepas kontak. */
  contact_id?: string
}

export interface TransactionFormValues {
  kind: TransactionKind
  amount: number | null
  transferFee: number | null
  accountId: string | null
  toAccountId: string | null
  categoryId: string | null
  occurredOn: Date | null
  scope: Scope
  businessId: string | null
  projectId: string | null
  description: string
  /** Opsional agar form jadwal (yang belum mendukung kontak/tujuan transfer) tetap cocok. */
  contactId?: string | null
  transferPurpose?: TransferPurpose
}
