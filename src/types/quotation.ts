import type { DateString, DecimalString, Money, Timestamp } from './common'
import type {
  CustomerProfile,
  DiscountType,
  InvoiceDiscount,
  InvoiceFormItem,
  InvoiceFormTax,
  InvoiceTax,
  InvoiceTaxInput,
  IssuerProfile,
} from './invoice'

/** `expired` dihitung server: quotation terkirim yang sudah lewat masa berlaku. */
export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'invoiced'

export interface QuotationItemInput {
  service_id?: string | null
  description: string
  qty: DecimalString
  unit?: string
  unit_price: Money
}

export interface QuotationItem {
  id: string
  service_id: string | null
  sort: number
  description: string
  qty: DecimalString
  unit: string
  unit_price: Money
  amount: Money
}

export interface Quotation {
  id: string
  number: string | null
  status: QuotationStatus
  is_expired: boolean
  business_id: string
  business_name: string
  project_id: string | null
  contact_id: string | null
  issue_date: DateString
  valid_until: DateString
  currency: string
  issuer: IssuerProfile
  customer: CustomerProfile
  /** Hanya ada di detail. */
  items?: QuotationItem[]
  taxes?: InvoiceTax[]
  discount_type: DiscountType | null
  discount_value: DecimalString | null
  subtotal: Money
  discount_amount: Money
  dpp: Money
  tax_add_total: Money
  tax_deduct_total: Money
  total: Money
  notes: string
  terms: string
  public_token: string | null
  sent_at: Timestamp | null
  decided_at: Timestamp | null
  converted_project_id: string | null
  converted_invoice_id: string | null
  created_at: Timestamp
  updated_at: Timestamp
}

export interface PublicQuotation {
  number: string | null
  status: QuotationStatus
  issue_date: DateString
  valid_until: DateString
  issuer: IssuerProfile
  customer: CustomerProfile
  items: QuotationItem[]
  taxes: InvoiceTax[]
  subtotal: Money
  discount_amount: Money
  dpp: Money
  tax_add_total: Money
  tax_deduct_total: Money
  total: Money
  notes: string
  terms: string
}

export interface QuotationFilters {
  status?: QuotationStatus
  contact_id?: string
  q?: string
}

/** Dipakai untuk membuat dan mengganti isi quotation draft (PUT, If-Match ETag). */
export interface QuotationInput {
  business_id: string
  project_id?: string
  contact_id?: string
  issue_date?: DateString
  valid_until?: DateString
  issuer?: IssuerProfile
  customer?: CustomerProfile
  items: QuotationItemInput[]
  discount?: InvoiceDiscount
  taxes: InvoiceTaxInput[]
  notes?: string
  terms?: string
}

export interface QuotationConvertInput {
  create_project: boolean
  /** Kosong = tagih penuh. Persen DP sebagai string desimal, mis. "50". */
  dp_percent?: DecimalString
}

export interface QuotationConvertResult {
  quotation: Quotation
  project_id: string | null
  invoice_id: string
}

export interface QuotationForm {
  businessId: string | null
  projectId: string | null
  contactId: string | null
  issueDate: Date | null
  validUntil: Date | null
  customer: CustomerProfile
  items: InvoiceFormItem[]
  discountType: DiscountType
  discountValue: DecimalString
  taxes: InvoiceFormTax[]
  notes: string
  terms: string
}
