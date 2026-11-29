import { addDays } from 'date-fns'

import { parseApiDate, toApiDate } from '@/lib/dates'
import { lineAmount } from '@/lib/invoice-calc'
import type { Business } from '@/types/business'
import type {
  CustomerProfile,
  InvoiceCalcInput,
  InvoiceCalcResult,
  InvoiceFormItem,
  InvoicePaperData,
  IssuerProfile,
  TaxMode,
} from '@/types/invoice'
import type { Quotation, QuotationForm, QuotationInput } from '@/types/quotation'

export const DEFAULT_VALID_DAYS = 14

let rowSeq = 0
export function rowKey(): string {
  rowSeq += 1
  return `q${Date.now().toString(36)}${rowSeq}`
}

export function emptyItem(): InvoiceFormItem {
  return { key: rowKey(), description: '', qty: '1', unit: '', unitPrice: null, serviceId: null }
}

export function emptyCustomer(): CustomerProfile {
  return { name: '', company: '', address: '', email: '', phone: '', npwp: '' }
}

/** Profil penerbit dari bisnis; quotation selalu memakai profil bisnisnya. */
export function issuerFor(business: Business | null | undefined): IssuerProfile {
  const src = business?.issuer ?? null
  return {
    business_name: src?.business_name || business?.name || '',
    address: src?.address ?? '',
    email: src?.email ?? '',
    phone: src?.phone ?? '',
    npwp: src?.npwp ?? '',
    logo_attachment_id: src?.logo_attachment_id ?? null,
    bank_accounts: [...(src?.bank_accounts ?? [])],
  }
}

export function emptyQuotationForm(businessId: string | null, projectId: string | null = null, today = new Date()): QuotationForm {
  return {
    businessId,
    projectId,
    contactId: null,
    issueDate: today,
    validUntil: addDays(today, DEFAULT_VALID_DAYS),
    customer: emptyCustomer(),
    items: [emptyItem()],
    discountType: 'percent',
    discountValue: '',
    taxes: [],
    notes: '',
    terms: 'Penawaran berlaku sampai tanggal yang tertera.',
  }
}

export function fromQuotation(q: Quotation): QuotationForm {
  return {
    businessId: q.business_id,
    projectId: q.project_id,
    contactId: q.contact_id,
    issueDate: parseApiDate(q.issue_date),
    validUntil: parseApiDate(q.valid_until),
    customer: { ...emptyCustomer(), ...q.customer },
    items: (q.items ?? []).map((it) => ({
      key: rowKey(),
      description: it.description,
      qty: it.qty,
      unit: it.unit ?? '',
      unitPrice: it.unit_price,
      serviceId: it.service_id,
    })),
    discountType: q.discount_type ?? 'percent',
    discountValue: q.discount_value && q.discount_value !== '0' ? q.discount_value : '',
    taxes: (q.taxes ?? []).map((t) => ({ key: rowKey(), name: t.name, rate: t.rate, mode: t.mode as TaxMode })),
    notes: q.notes ?? '',
    terms: q.terms ?? '',
  }
}

export function normalizeDecimal(value: string): string {
  return (value ?? '').trim().replace(',', '.')
}

export function filledItems(v: QuotationForm): InvoiceFormItem[] {
  return v.items.filter((it) => it.description.trim() || it.unitPrice !== null)
}

export function toCalcInput(v: QuotationForm): InvoiceCalcInput {
  const discountValue = normalizeDecimal(v.discountValue)
  return {
    items: filledItems(v).map((it) => ({
      description: it.description.trim(),
      qty: normalizeDecimal(it.qty),
      unit: it.unit.trim() || undefined,
      unit_price: Math.trunc(it.unitPrice ?? 0),
    })),
    discount: discountValue && discountValue !== '0' ? { type: v.discountType, value: discountValue } : null,
    taxes: v.taxes.map((t) => ({ name: t.name.trim(), rate: normalizeDecimal(t.rate), mode: t.mode })),
  }
}

export function toPayload(v: QuotationForm): QuotationInput {
  const calc = toCalcInput(v)
  return {
    business_id: v.businessId ?? '',
    project_id: v.projectId ?? undefined,
    contact_id: v.contactId ?? undefined,
    issue_date: v.issueDate ? toApiDate(v.issueDate) : undefined,
    valid_until: v.validUntil ? toApiDate(v.validUntil) : undefined,
    customer: v.customer,
    items: filledItems(v).map((it, i) => ({ ...calc.items[i]!, service_id: it.serviceId ?? undefined })),
    discount: calc.discount ?? undefined,
    taxes: calc.taxes,
    notes: v.notes.trim(),
    terms: v.terms.trim(),
  }
}

export function formToPaper(v: QuotationForm, calc: InvoiceCalcResult | null, issuer: IssuerProfile, number: string | null): InvoicePaperData {
  const items = filledItems(v)
  return {
    number,
    status: 'draft',
    issue_date: v.issueDate ? toApiDate(v.issueDate) : null,
    due_date: v.validUntil ? toApiDate(v.validUntil) : null,
    issuer,
    customer: v.customer,
    items: items.map((it, i) => ({
      key: it.key,
      description: it.description,
      qty: normalizeDecimal(it.qty) || '0',
      unit: it.unit,
      unit_price: it.unitPrice ?? 0,
      amount: calc?.item_amounts[i] ?? lineAmount(normalizeDecimal(it.qty), it.unitPrice),
    })),
    discount: normalizeDecimal(v.discountValue) ? { type: v.discountType, value: normalizeDecimal(v.discountValue) } : null,
    taxes: v.taxes.map((t, j) => ({ key: t.key, name: t.name, rate: normalizeDecimal(t.rate) || '0', mode: t.mode, amount: calc?.tax_amounts[j] ?? null })),
    subtotal: calc?.subtotal ?? null,
    discount_amount: calc?.discount_amount ?? null,
    dpp: calc?.dpp ?? null,
    total: calc?.total ?? null,
    notes: v.notes,
    terms: v.terms,
  }
}
