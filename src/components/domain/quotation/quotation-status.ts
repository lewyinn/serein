import { PhCheckCircle, PhClock, PhNotePencil, PhPaperPlaneTilt, PhProhibit, PhReceipt, PhXCircle } from '@phosphor-icons/vue'

import type { TagSpec } from '@/lib/tags'
import type { InvoicePaperData } from '@/types/invoice'
import type { PublicQuotation, Quotation, QuotationStatus } from '@/types/quotation'

export const QUOTATION_STATUS_ORDER: QuotationStatus[] = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'invoiced']

export const QUOTATION_STATUS: Record<QuotationStatus, TagSpec> = {
  draft: { severity: 'secondary', label: 'Draft', icon: PhNotePencil },
  sent: { severity: 'info', label: 'Terkirim', icon: PhPaperPlaneTilt },
  accepted: { severity: 'success', label: 'Diterima', icon: PhCheckCircle },
  rejected: { severity: 'danger', label: 'Ditolak', icon: PhXCircle },
  expired: { severity: 'warn', label: 'Kedaluwarsa', icon: PhClock },
  invoiced: { severity: 'contrast', label: 'Jadi invoice', icon: PhReceipt },
}

export function quotationStatusTag(status: string | null | undefined): TagSpec {
  return QUOTATION_STATUS[status as QuotationStatus] ?? { severity: 'secondary', label: '—', icon: PhProhibit }
}

/** Status yang boleh dikonversi menjadi invoice (expired = masih "sent" di server). */
export function canConvertQuotation(q: Pick<Quotation, 'status'>): boolean {
  return q.status === 'sent' || q.status === 'accepted' || q.status === 'expired'
}

/** Cap pada kertas penawaran. */
export function quotationStamp(status: QuotationStatus): string | null {
  if (status === 'accepted') return 'DITERIMA'
  if (status === 'rejected') return 'DITOLAK'
  if (status === 'expired') return 'KEDALUWARSA'
  return null
}

/** Ubah quotation (detail atau publik) menjadi data kertas yang dipakai InvoicePaper. */
export function quotationToPaper(q: Quotation | PublicQuotation): InvoicePaperData {
  const discountType = 'discount_type' in q ? q.discount_type : null
  const discountValue = 'discount_value' in q ? q.discount_value : null
  return {
    number: q.number,
    status: 'draft',
    issue_date: q.issue_date,
    due_date: q.valid_until,
    issuer: q.issuer,
    customer: q.customer,
    items: (q.items ?? []).map((it) => ({
      key: it.id,
      description: it.description,
      qty: it.qty,
      unit: it.unit ?? '',
      unit_price: it.unit_price,
      amount: it.amount,
    })),
    discount: discountType && discountValue ? { type: discountType, value: discountValue } : null,
    taxes: (q.taxes ?? []).map((t) => ({ key: t.id, name: t.name, rate: t.rate, mode: t.mode, amount: t.amount })),
    subtotal: q.subtotal,
    discount_amount: q.discount_amount,
    dpp: q.dpp,
    total: q.total,
    notes: q.notes,
    terms: q.terms,
  }
}
