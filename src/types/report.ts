// Laporan laba rugi & rekap pajak bisnis, mengikuti backend/model/dto/bizops_dto.go.

import type { DateString, DecimalString, Money } from './common'
import type { TaxMode } from './invoice'

export interface ReportPeriod {
  from: DateString
  to: DateString
}

/** Satu baris laporan (per kategori atau sumber). */
export interface ReportLine {
  category_id: string | null
  label: string
  amount: Money
}

export interface PnLReport {
  from: DateString
  to: DateString
  business_id: string | null
  revenue: ReportLine[]
  expenses: ReportLine[]
  total_revenue: Money
  total_expense: Money
  net_profit: Money
  /** String desimal ("" bila belum ada pendapatan). */
  net_margin_pct: DecimalString
  /** Suntik modal pemilik: bukan pendapatan, tidak masuk laba. */
  capital_injected: Money
  /** Prive (penarikan pemilik): bukan beban, tidak masuk laba. */
  owner_drawn: Money
}

export interface TaxReportRow {
  invoice_id: string
  invoice_number: string
  issue_date: DateString
  status: string
  customer_name: string
  customer_npwp: string
  tax_name: string
  rate: DecimalString
  mode: TaxMode
  dpp: Money
  amount: Money
}

export interface TaxReport {
  from: DateString
  to: DateString
  /** PPN (pajak penambah) dari invoice lunas. */
  collected: TaxReportRow[]
  /** PPh yang dipotong klien dari invoice lunas. */
  withheld: TaxReportRow[]
  /** Pajak dari invoice terbit yang belum lunas. */
  projected: TaxReportRow[]
  total_collected: Money
  total_withheld: Money
  total_projected: Money
  projected_pending: number
}
