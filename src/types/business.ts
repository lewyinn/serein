import type { Timestamp } from './common'
import type { IssuerProfile } from './invoice'

export interface Business {
  id: string
  name: string
  code: string
  color: string
  /** Kosong = memakai format nomor invoice di Pengaturan. */
  invoice_number_format: string
  issuer: IssuerProfile
  /** Kosong = QUO-{CODE}-{YYYY}-{SEQ:4}. */
  quotation_number_format: string
  /** Akun penerima default untuk pembayaran bisnis ini. */
  default_account_id: string | null
  archived_at: Timestamp | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface BusinessInput {
  name: string
  code: string
  color?: string
  invoice_number_format?: string
  issuer?: IssuerProfile | null
  /** Wajib memuat {SEQ:n} bila diisi. */
  quotation_number_format?: string
  default_account_id?: string | null
  archived?: boolean
}

/** Nilai header X-Serein-Workspace: semua data, pribadi, atau id bisnis. */
export type WorkspaceId = 'all' | 'personal' | (string & {})
export type WorkspaceKind = 'all' | 'personal' | 'business'
