import { api, unwrap, unwrapPage } from '@/services/http'
import type { ApiResponse, Paginated, PaginatedResponse } from '@/types/common'
import type {
  Attachment,
  Transaction,
  TransactionFilters,
  TransactionInput,
  TransactionPatch,
  TransactionSummary,
} from '@/types/transaction'

export const transactionService = {
  async list(filters?: TransactionFilters): Promise<Paginated<Transaction, TransactionSummary>> {
    const { all_workspaces: allWorkspaces, ...params } = filters ?? {}
    const res = await api.get<PaginatedResponse<Transaction, TransactionSummary>>('v1/transactions', {
      params,
      headers: allWorkspaces ? { 'X-Serein-Workspace': 'all' } : undefined,
    })
    return unwrapPage(res)
  },
  async get(id: string): Promise<Transaction> {
    const res = await api.get<ApiResponse<Transaction>>(`v1/transactions/${id}`)
    return unwrap(res)
  },
  async create(body: TransactionInput, idempotencyKey?: string): Promise<Transaction> {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    const res = await api.post<ApiResponse<Transaction>>('v1/transactions', body, { headers })
    return unwrap(res)
  },
  async update(id: string, body: TransactionPatch): Promise<Transaction> {
    const res = await api.patch<ApiResponse<Transaction>>(`v1/transactions/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/transactions/${id}`)
  },
  async exportCsv(filters?: TransactionFilters): Promise<Blob> {
    const { all_workspaces: allWorkspaces, ...params } = filters ?? {}
    const res = await api.get<Blob>('v1/transactions', {
      params: { ...params, format: 'csv' },
      headers: allWorkspaces ? { Accept: 'text/csv', 'X-Serein-Workspace': 'all' } : { Accept: 'text/csv' },
      responseType: 'blob',
    })
    return res.data
  },
  async listAttachments(txId: string): Promise<Attachment[]> {
    const res = await api.get<ApiResponse<Attachment[]>>(`v1/transactions/${txId}/attachments`)
    return unwrap(res) ?? []
  },
  async uploadAttachment(txId: string, file: File): Promise<Attachment> {
    const formData = new FormData()
    formData.append('file', file)
    const res = await api.post<ApiResponse<Attachment>>(`v1/transactions/${txId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrap(res)
  },
  async deleteAttachment(attachmentId: string): Promise<void> {
    await api.delete(`v1/attachments/${attachmentId}`)
  },
  async fetchContentBlobUrl(relativeUrl: string): Promise<string> {
    const res = await api.get<Blob>(relativeUrl, { responseType: 'blob' })
    return URL.createObjectURL(res.data)
  },
}
