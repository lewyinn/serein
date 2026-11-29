import { api, unwrap } from '@/services/http'
import type { ApiResponse } from '@/types/common'
import type {
  PublicQuotation,
  Quotation,
  QuotationConvertInput,
  QuotationConvertResult,
  QuotationFilters,
  QuotationInput,
} from '@/types/quotation'

export interface QuotationWithEtag {
  quotation: Quotation
  etag: string | null
}

function etagOf(headers: unknown): string | null {
  const etag = (headers as Record<string, unknown> | undefined)?.etag
  return typeof etag === 'string' ? etag : null
}

/** Penawaran harga (quotation). Daftar mengikuti workspace aktif lewat header X-Serein-Workspace. */
export const quotationService = {
  async list(filters: QuotationFilters = {}): Promise<Quotation[]> {
    return unwrap(await api.get<ApiResponse<Quotation[]>>('v1/quotations', { params: filters })) ?? []
  },
  async get(id: string): Promise<QuotationWithEtag> {
    const res = await api.get<ApiResponse<Quotation>>(`v1/quotations/${id}`)
    return { quotation: unwrap(res), etag: etagOf(res.headers) }
  },
  async create(body: QuotationInput): Promise<QuotationWithEtag> {
    const res = await api.post<ApiResponse<Quotation>>('v1/quotations', body)
    return { quotation: unwrap(res), etag: etagOf(res.headers) }
  },
  /** Ganti isi quotation draft. ETag lama dikirim lewat If-Match; 412 berarti data sudah berubah. */
  async update(id: string, body: QuotationInput, etag?: string | null): Promise<QuotationWithEtag> {
    const headers = etag ? { 'If-Match': etag } : undefined
    const res = await api.put<ApiResponse<Quotation>>(`v1/quotations/${id}`, body, { headers })
    return { quotation: unwrap(res), etag: etagOf(res.headers) }
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/quotations/${id}`)
  },
  /** Terbitkan nomor (mis. QUO-SR-2026-0001) dan token publik. */
  async send(id: string): Promise<QuotationWithEtag> {
    const res = await api.post<ApiResponse<Quotation>>(`v1/quotations/${id}/send`)
    return { quotation: unwrap(res), etag: etagOf(res.headers) }
  },
  async setStatus(id: string, status: 'accepted' | 'rejected' | 'sent'): Promise<QuotationWithEtag> {
    const res = await api.post<ApiResponse<Quotation>>(`v1/quotations/${id}/status`, { status })
    return { quotation: unwrap(res), etag: etagOf(res.headers) }
  },
  async convert(id: string, body: QuotationConvertInput): Promise<QuotationConvertResult> {
    return unwrap(await api.post<ApiResponse<QuotationConvertResult>>(`v1/quotations/${id}/convert`, body))
  },
  async downloadPdf(id: string): Promise<Blob> {
    const res = await api.get<Blob>(`v1/quotations/${id}/pdf`, { responseType: 'blob' })
    return res.data
  },
  async getPublic(token: string): Promise<PublicQuotation> {
    return unwrap(await api.get<ApiResponse<PublicQuotation>>(`v1/public/quotations/${token}`))
  },
  async downloadPublicPdf(token: string): Promise<Blob> {
    const res = await api.get<Blob>(`v1/public/quotations/${token}/pdf`, { responseType: 'blob' })
    return res.data
  },
  publicLogoUrl(token: string): string {
    const base = String(api.defaults.baseURL ?? '').replace(/\/+$/, '')
    return `${base}/v1/public/quotations/${token}/logo`
  },
}
