import type { DateString, Money, Timestamp } from './common'

export type ContactKind = 'client' | 'vendor' | 'both'

/** Klien atau vendor milik satu bisnis; business_id null = berlaku untuk semua bisnis. */
export interface Contact {
  id: string
  business_id: string | null
  kind: ContactKind
  name: string
  pic_name: string
  email: string
  phone: string
  address: string
  tax_id: string
  default_due_days: number
  notes: string
  archived_at: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
  /** Total uang masuk (pembayaran invoice + pemasukan langsung). */
  total_collected: Money
  /** Sisa tagihan invoice yang belum dibayar. */
  outstanding: Money
  /** Total pengeluaran ke kontak (vendor). */
  total_spent: Money
}

export interface ContactInput {
  business_id?: string | null
  kind: ContactKind
  name: string
  pic_name?: string
  email?: string
  phone?: string
  address?: string
  tax_id?: string
  default_due_days?: number
  notes?: string
  archived?: boolean
}

export interface ContactLinkedItem {
  id: string
  label: string
  status: string
  amount: Money
  date: DateString
}

export interface ContactDetail extends Contact {
  invoices: ContactLinkedItem[]
  quotations: ContactLinkedItem[]
  projects: ContactLinkedItem[]
  subscriptions: ContactLinkedItem[]
}

export interface ContactFilters {
  kind?: 'client' | 'vendor'
  q?: string
  include_archived?: boolean
}

/** Item katalog layanan (rate card) untuk mengisi baris invoice/quotation. */
export interface CatalogService {
  id: string
  business_id: string | null
  code: string
  name: string
  description: string
  unit: string
  unit_price: Money
  archived_at: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface CatalogServiceInput {
  business_id?: string | null
  code?: string
  name: string
  description?: string
  unit?: string
  unit_price: Money
  archived?: boolean
}
