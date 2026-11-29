import type { DateString, DecimalString, Money, PageQuery, Timestamp } from './common'

export type InvoiceStatus = 'draft' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'void'
export type DiscountType = 'percent' | 'amount'
export type TaxMode = 'add' | 'deduct'

export interface BankAccount {
  bank: string
  number: string
  holder: string
}

export interface IssuerProfile {
  business_name: string
  address?: string
  email?: string
  phone?: string
  npwp?: string
  logo_attachment_id?: string | null
  bank_accounts?: BankAccount[]
}

export interface CustomerProfile {
  name: string
  company?: string
  address?: string
  email?: string
  phone?: string
  npwp?: string
}

export interface InvoiceDiscount {
  type: DiscountType
  value: DecimalString
}

export interface InvoiceItemInput {
  description: string
  qty: DecimalString
  unit?: string
  unit_price: Money
}

export interface InvoiceTaxInput {
  name: string
  rate: DecimalString
  mode: TaxMode
}

export interface InvoiceItem extends InvoiceItemInput {
  id: string
  sort: number
  unit: string
  amount: Money
}

export interface InvoiceTax extends InvoiceTaxInput {
  id: string
  sort: number
  amount: Money
}

export interface InvoicePayment {
  id: string
  invoice_id: string
  account_id: string
  account_name?: string
  amount: Money
  paid_on: DateString
  note: string
  created_at: Timestamp
}

export interface Invoice {
  id: string
  number: string | null
  status: InvoiceStatus
  is_overdue: boolean
  project_id: string | null
  project_name?: string | null
  /** Kontak klien di direktori Klien & Vendor. */
  contact_id?: string | null
  /** Diisi server bila invoice berasal dari konversi quotation. */
  quotation_id?: string | null
  business_id: string | null
  /** Read-only, dari tabel bisnis. */
  business_name?: string | null
  issue_date: DateString
  due_date: DateString
  currency: string
  issuer: IssuerProfile
  customer: CustomerProfile
  discount: InvoiceDiscount | null
  items?: InvoiceItem[]
  taxes?: InvoiceTax[]
  subtotal: Money
  discount_amount: Money
  dpp: Money
  tax_add_total: Money
  tax_deduct_total: Money
  total: Money
  amount_paid: Money
  amount_due: Money
  notes: string
  terms: string
  public_token?: string | null
  sent_at?: Timestamp | null
  paid_at?: Timestamp | null
  voided_at?: Timestamp | null
  payments?: InvoicePayment[]
  created_at: Timestamp
  updated_at: Timestamp
}

export type PublicInvoice = Pick<
  Invoice,
  | 'number'
  | 'status'
  | 'is_overdue'
  | 'issue_date'
  | 'due_date'
  | 'currency'
  | 'issuer'
  | 'customer'
  | 'discount'
  | 'subtotal'
  | 'discount_amount'
  | 'dpp'
  | 'tax_add_total'
  | 'tax_deduct_total'
  | 'total'
  | 'amount_paid'
  | 'amount_due'
  | 'notes'
  | 'terms'
> & { items: InvoiceItem[]; taxes: InvoiceTax[] }

export interface InvoiceListSummary {
  outstanding_total: Money
  overdue_total: Money
  paid_this_month: Money
}

export interface InvoiceFilters extends PageQuery {
  status?: InvoiceStatus
  project_id?: string
  from?: DateString
  to?: DateString
  q?: string
}

export interface InvoiceInput {
  source_invoice_id?: string
  project_id?: string
  business_id?: string
  /** Patch: "" melepas kontak. */
  contact_id?: string
  issue_date?: DateString
  due_date?: DateString
  issuer?: IssuerProfile
  customer?: CustomerProfile
  items?: InvoiceItemInput[]
  discount?: InvoiceDiscount
  taxes?: InvoiceTaxInput[]
  notes?: string
  terms?: string
}

export interface InvoicePatch extends Omit<InvoiceInput, 'source_invoice_id'> {
  status?: InvoiceStatus
  clear_project_id?: boolean
  clear_discount?: boolean
}

export interface InvoiceCalcInput {
  items: InvoiceItemInput[]
  discount?: InvoiceDiscount | null
  taxes: InvoiceTaxInput[]
}

export interface InvoiceCalcResult {
  item_amounts: Money[]
  subtotal: Money
  discount_amount: Money
  dpp: Money
  tax_amounts: Money[]
  tax_add_total: Money
  tax_deduct_total: Money
  total: Money
}

export interface InvoicePaymentInput {
  paid_on: DateString
  amount: Money
  account_id: string
  note?: string
}

export interface ShareLink {
  public_token: string
  url: string
  created_at: Timestamp
}

export interface InvoicePaperData {
  number: string | null
  status: InvoiceStatus
  is_overdue?: boolean
  issue_date: DateString | null
  due_date: DateString | null
  issuer: IssuerProfile
  customer: CustomerProfile
  items: Array<{ key: string; description: string; qty: DecimalString; unit: string; unit_price: Money; amount: Money | null }>
  discount: InvoiceDiscount | null
  taxes: Array<{ key: string; name: string; rate: DecimalString; mode: TaxMode; amount: Money | null }>
  subtotal: Money | null
  discount_amount: Money | null
  dpp: Money | null
  total: Money | null
  amount_paid?: Money
  amount_due?: Money
  notes: string
  terms: string
}

export interface InvoiceFormItem {
  key: string
  description: string
  qty: DecimalString
  unit: string
  unitPrice: number | null
  /** Item katalog asal baris (dipakai quotation). */
  serviceId?: string | null
}

export interface InvoiceFormTax {
  key: string
  name: string
  rate: DecimalString
  mode: TaxMode
}

export interface InvoiceForm {
  businessId: string | null
  projectId: string | null
  contactId: string | null
  issueDate: Date | null
  dueDate: Date | null
  issuer: IssuerProfile
  customer: CustomerProfile
  items: InvoiceFormItem[]
  discountType: DiscountType
  discountValue: DecimalString
  taxes: InvoiceFormTax[]
  notes: string
  terms: string
}
