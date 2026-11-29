import type { Invoice, InvoiceStatus } from '@/types/invoice'

export const INVOICE_STATUS_ORDER: InvoiceStatus[] = ['draft', 'sent', 'partially_paid', 'overdue', 'paid', 'void']

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Terkirim',
  partially_paid: 'Sebagian',
  overdue: 'Jatuh tempo',
  paid: 'Lunas',
  void: 'Void',
}

export function groupStatus(inv: Pick<Invoice, 'status' | 'is_overdue'>): InvoiceStatus {
  if (inv.status === 'sent' && inv.is_overdue) return 'overdue'
  return inv.status
}

export function sortByStatusGroup<T extends Pick<Invoice, 'status' | 'is_overdue' | 'due_date'>>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const s = INVOICE_STATUS_ORDER.indexOf(groupStatus(a)) - INVOICE_STATUS_ORDER.indexOf(groupStatus(b))
    return s || a.due_date.localeCompare(b.due_date)
  })
}

export function canEditInvoice(inv: Pick<Invoice, 'status' | 'amount_paid'>): boolean {
  return inv.status === 'draft' || ((inv.status === 'sent' || inv.status === 'overdue') && inv.amount_paid === 0)
}

export function canReceivePayment(inv: Pick<Invoice, 'status' | 'amount_due'>): boolean {
  return ['sent', 'partially_paid', 'overdue'].includes(inv.status) && inv.amount_due > 0
}
