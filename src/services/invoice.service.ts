import { api, unwrap, unwrapPage } from '@/services/http'
import type { ApiResponse, Paginated, PaginatedResponse } from '@/types/common'
import type {
  CustomerProfile,
  Invoice,
  InvoiceCalcInput,
  InvoiceCalcResult,
  InvoiceFilters,
  InvoiceInput,
  InvoiceListSummary,
  InvoicePatch,
  InvoicePayment,
  InvoicePaymentInput,
  IssuerProfile,
  PublicInvoice,
  ShareLink,
} from '@/types/invoice'
import type { Attachment } from '@/types/transaction'

export interface InvoiceWithEtag {
  invoice: Invoice
  etag: string | null
}

export const invoiceService = {
  async list(filters?: InvoiceFilters): Promise<Paginated<Invoice, InvoiceListSummary>> {
    const res = await api.get<PaginatedResponse<Invoice, InvoiceListSummary>>('v1/invoices', { params: filters })
    return unwrapPage(res)
  },
  async get(id: string): Promise<InvoiceWithEtag> {
    const res = await api.get<ApiResponse<Invoice>>(`v1/invoices/${id}`, {
      params: { include: 'payments' },
    })
    const etag = typeof res.headers?.etag === 'string' ? res.headers.etag : null
    return { invoice: unwrap(res), etag }
  },
  async create(body: InvoiceInput): Promise<InvoiceWithEtag> {
    const res = await api.post<ApiResponse<Invoice>>('v1/invoices', body)
    const etag = typeof res.headers?.etag === 'string' ? res.headers.etag : null
    return { invoice: unwrap(res), etag }
  },
  async update(id: string, body: InvoicePatch, etag?: string | null): Promise<InvoiceWithEtag> {
    const headers = etag ? { 'If-Match': etag } : undefined
    const res = await api.patch<ApiResponse<Invoice>>(`v1/invoices/${id}`, body, { headers })
    const nextEtag = typeof res.headers?.etag === 'string' ? res.headers.etag : null
    return { invoice: unwrap(res), etag: nextEtag }
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/invoices/${id}`)
  },
  async calculate(body: InvoiceCalcInput): Promise<InvoiceCalcResult> {
    const res = await api.post<ApiResponse<InvoiceCalcResult>>('v1/invoice-calculations', body)
    return unwrap(res)
  },
  async downloadPdf(id: string): Promise<Blob> {
    const res = await api.get<Blob>(`v1/invoices/${id}/pdf`, { responseType: 'blob' })
    return res.data
  },
  async ensureShareLink(id: string): Promise<ShareLink> {
    const res = await api.put<ApiResponse<ShareLink>>(`v1/invoices/${id}/share-link`)
    return unwrap(res)
  },
  async revokeShareLink(id: string): Promise<void> {
    await api.delete(`v1/invoices/${id}/share-link`)
  },
  async recordPayment(id: string, body: InvoicePaymentInput, idempotencyKey?: string): Promise<InvoicePayment> {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    const res = await api.post<ApiResponse<InvoicePayment>>(`v1/invoices/${id}/payments`, body, { headers })
    return unwrap(res)
  },
  async deletePayment(id: string, paymentId: string): Promise<Invoice> {
    const res = await api.delete<ApiResponse<Invoice>>(`v1/invoices/${id}/payments/${paymentId}`)
    return unwrap(res)
  },
  async listIssuerProfiles(q?: string): Promise<IssuerProfile[]> {
    const res = await api.get<ApiResponse<IssuerProfile[]>>('v1/issuer-profiles', {
      params: q ? { q } : undefined,
    })
    return unwrap(res) ?? []
  },
  async listCustomerProfiles(q?: string): Promise<CustomerProfile[]> {
    const res = await api.get<ApiResponse<CustomerProfile[]>>('v1/customer-profiles', {
      params: q ? { q } : undefined,
    })
    return unwrap(res) ?? []
  },
  async uploadLogo(file: File): Promise<Attachment> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('owner_type', 'invoice_logo')
    const res = await api.post<ApiResponse<Attachment>>('v1/attachments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrap(res)
  },
  async getPublic(token: string): Promise<PublicInvoice> {
    const res = await api.get<ApiResponse<PublicInvoice>>(`v1/public/invoices/${token}`)
    return unwrap(res)
  },
  async downloadPublicPdf(token: string): Promise<Blob> {
    const res = await api.get<Blob>(`v1/public/invoices/${token}/pdf`, { responseType: 'blob' })
    return res.data
  },
  publicLogoUrl(token: string): string {
    const base = String(api.defaults.baseURL ?? '').replace(/\/+$/, '')
    return `${base}/v1/public/invoices/${token}/logo`
  },
}
