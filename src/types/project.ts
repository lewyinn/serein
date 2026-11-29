import type { Money, PageQuery, Timestamp } from './common'

export type ProjectStatus = 'active' | 'completed' | 'archived'

export interface ProjectSummary {
  contract_value: Money | null
  invoiced_total: Money
  paid_total: Money
  outstanding: Money
  uninvoiced: Money
  income_total: Money
  expense_total: Money
  profit: Money
  /** Laba bersih / pemasukan diterima x 100, string desimal ("" bila belum ada pemasukan). */
  margin_pct: string
}

export interface Project {
  id: string
  name: string
  client_name: string
  business_id: string | null
  /** Read-only, dari tabel bisnis. */
  business_name: string | null
  status: ProjectStatus
  contract_value: Money | null
  notes: string
  /** Kontak klien dari direktori (opsional). */
  contact_id: string | null
  summary?: ProjectSummary
  created_at: Timestamp
  updated_at: Timestamp
}

export interface ProjectFilters extends PageQuery {
  status?: ProjectStatus
  q?: string
}

export interface ProjectInput {
  name: string
  client_name?: string
  business_id?: string
  status?: ProjectStatus
  contract_value?: Money
  notes?: string
  contact_id?: string
}

/** `contact_id: ""` melepas kontak klien. */
export interface ProjectPatch extends Partial<ProjectInput> {
  clear_business_id?: boolean
  clear_contract_value?: boolean
}

export interface ProjectForm {
  name: string
  clientName: string
  businessId: string | null
  status: ProjectStatus
  contractValue: number | null
  notes: string
  contactId: string | null
}
