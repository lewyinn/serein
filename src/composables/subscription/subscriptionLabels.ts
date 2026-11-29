// Label & teks bantu langganan klien/platform.

import { dueText } from '@/lib/subscriptions'
import type { BillingMode, SubscriptionBill, SubscriptionBillStatus, SubscriptionDirection } from '@/types/subscription'

export { dueText }

type Severity = 'success' | 'secondary' | 'danger' | 'warn' | 'info' | 'contrast'

export const BILL_STATUS: Record<SubscriptionBillStatus, { label: string; severity: Severity }> = {
  paid: { label: 'Lunas', severity: 'success' },
  skipped: { label: 'Dilewati', severity: 'secondary' },
  overdue: { label: 'Terlambat', severity: 'danger' },
  due_today: { label: 'Hari ini', severity: 'warn' },
  upcoming: { label: 'Belum jatuh tempo', severity: 'info' },
  invoiced: { label: 'Sudah diinvoice', severity: 'contrast' },
}

export function billStatus(status: string): { label: string; severity: Severity } {
  return BILL_STATUS[status as SubscriptionBillStatus] ?? { label: status, severity: 'secondary' }
}

/** Periode yang masih bisa ditandai lunas atau dilewati. */
export function isBillOpen(status: SubscriptionBillStatus): boolean {
  return status === 'overdue' || status === 'due_today' || status === 'upcoming'
}

export function isExpense(direction: SubscriptionDirection | string | null | undefined): boolean {
  return direction === 'expense'
}

/** Teks yang berbeda antara langganan klien (pemasukan) dan platform (pengeluaran). */
export function directionText(direction: SubscriptionDirection | string | null | undefined) {
  const expense = isExpense(direction)
  return {
    party: expense ? 'Vendor / platform' : 'Klien',
    partyPlaceholder: expense ? 'mis. Vercel' : 'mis. PT Maju Jaya',
    service: expense ? 'Paket / layanan' : 'Layanan',
    servicePlaceholder: expense ? 'mis. Vercel Pro' : 'mis. Maintenance website',
    account: expense ? 'Akun pembayar' : 'Akun penerima',
    paidTotal: expense ? 'Total dibayar' : 'Total diterima',
    billLabel: expense ? 'Tagihan platform' : 'Tagihan klien',
    ledger: expense ? 'pengeluaran' : 'pemasukan',
    payAction: expense ? 'Bayar' : 'Lunas',
    contactKind: (expense ? 'vendor' : 'client') as 'client' | 'vendor',
  }
}

export interface BillingModeOption {
  value: BillingMode
  label: string
  hint: string
}

/** Pilihan mode tagihan per arah langganan; `remindDays` dipakai untuk teks H-N. */
export function billingModeOptions(direction: SubscriptionDirection, remindDays: number): BillingModeOption[] {
  if (direction === 'expense') {
    return [
      { value: 'confirm', label: 'Konfirmasi manual', hint: 'Serein mengingatkan, lalu Anda tandai sudah dibayar.' },
      { value: 'auto_post', label: 'Potong saldo otomatis', hint: 'Potong saldo otomatis saat jatuh tempo.' },
    ]
  }
  return [
    { value: 'manual_collect', label: 'Tagih manual', hint: 'Serein mengingatkan, lalu Anda tandai lunas saat uang masuk.' },
    { value: 'auto_post', label: 'Catat otomatis', hint: 'Pemasukan langsung dicatat saat jatuh tempo.' },
    { value: 'auto_invoice', label: 'Invoice otomatis', hint: `Buat draft invoice otomatis H-${remindDays}, tinggal dikirim ke klien.` },
  ]
}

export function defaultBillingMode(direction: SubscriptionDirection): BillingMode {
  return direction === 'expense' ? 'confirm' : 'manual_collect'
}

export function billingModeLabel(sub: { direction: SubscriptionDirection; billing_mode: BillingMode | '' }): string {
  const mode = sub.billing_mode || defaultBillingMode(sub.direction)
  return billingModeOptions(sub.direction, 0).find((o) => o.value === mode)?.label ?? mode
}

/** Kalimat status periode di riwayat & daftar jatuh tempo. */
export function billCaption(bill: Pick<SubscriptionBill, 'status' | 'days_until_due' | 'direction'>, paidOnText: string): string {
  if (bill.status === 'paid') return `${isExpense(bill.direction) ? 'Dibayar' : 'Diterima'} ${paidOnText}`
  if (bill.status === 'invoiced') return 'Ditagih lewat invoice'
  if (bill.status === 'skipped') return 'Tidak ditagih'
  return dueText(bill)
}
