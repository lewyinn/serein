// Ekspor CSV laporan bisnis, dibuat di sisi klien dari data respons server.
// Nominal ditulis apa adanya sebagai bilangan bulat Rupiah; persentase tetap string dari server.

import type { Money } from '@/types/common'
import type { PnLReport, TaxReport, TaxReportRow } from '@/types/report'

type Cell = string | Money | null | undefined

function cell(value: Cell): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return String(Math.trunc(value))
  // Cegah formula injection saat dibuka di spreadsheet.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(rows: Cell[][]): string {
  // BOM agar Excel membaca UTF-8 dengan benar (sama seperti ekspor transaksi di backend).
  return `﻿${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}

export function pnlCsv(r: PnLReport): string {
  const rows: Cell[][] = [
    ['Laporan laba rugi', r.from, r.to],
    [],
    ['Kelompok', 'Keterangan', 'Nominal (Rp)'],
    ...r.revenue.map((l): Cell[] => ['Pendapatan', l.label, l.amount]),
    ['Total pendapatan', '', r.total_revenue],
    ...r.expenses.map((l): Cell[] => ['Beban', l.label, l.amount]),
    ['Total beban', '', r.total_expense],
    ['Laba bersih', '', r.net_profit],
    ['Margin bersih (%)', '', r.net_margin_pct],
    [],
    ['Di luar laba rugi', 'Suntik modal', r.capital_injected],
    ['Di luar laba rugi', 'Prive', r.owner_drawn],
  ]
  return toCsv(rows)
}

export function taxCsv(r: TaxReport): string {
  const group = (label: string, list: TaxReportRow[]): Cell[][] =>
    list.map((t) => [label, t.invoice_number, t.issue_date, t.status, t.customer_name, t.customer_npwp, t.tax_name, t.rate, t.dpp, t.amount])
  const rows: Cell[][] = [
    ['Rekap pajak', r.from, r.to],
    [],
    ['Kelompok', 'Nomor invoice', 'Tanggal terbit', 'Status', 'Klien', 'NPWP', 'Pajak', 'Tarif (%)', 'DPP (Rp)', 'Pajak (Rp)'],
    ...group('PPN dipungut', r.collected),
    ...group('PPh dipotong klien', r.withheld),
    ...group('Proyeksi (belum lunas)', r.projected),
    [],
    ['Total PPN dipungut', '', '', '', '', '', '', '', '', r.total_collected],
    ['Total PPh dipotong', '', '', '', '', '', '', '', '', r.total_withheld],
    ['Total proyeksi', '', '', '', '', '', '', '', '', r.total_projected],
  ]
  return toCsv(rows)
}

export function downloadCsv(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
