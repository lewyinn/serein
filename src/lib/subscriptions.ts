import type { SubscriptionBill } from '@/types/subscription'

/** Kalimat singkat posisi tagihan terhadap hari ini. */
export function dueText(bill: Pick<SubscriptionBill, 'status' | 'days_until_due'>): string {
  const d = bill.days_until_due
  if (bill.status === 'due_today' || d === 0) return 'Jatuh tempo hari ini'
  if (d < 0) return `Terlambat ${Math.abs(d)} hari`
  if (d === 1) return 'Jatuh tempo besok'
  return `${d} hari lagi`
}
