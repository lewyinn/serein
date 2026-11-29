import { api, unwrap, unwrapPage } from '@/services/http'
import type { ApiResponse, Paginated, PaginatedResponse } from '@/types/common'
import type { Invoice } from '@/types/invoice'
import type { Project, ProjectFilters, ProjectInput, ProjectPatch } from '@/types/project'
import type { Transaction, TransactionSummary } from '@/types/transaction'

export const projectService = {
  async list(filters?: ProjectFilters): Promise<Project[]> {
    const res = await api.get<ApiResponse<Project[]>>('v1/projects', { params: filters })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<Project> {
    const res = await api.get<ApiResponse<Project>>(`v1/projects/${id}`)
    return unwrap(res)
  },
  async create(body: ProjectInput): Promise<Project> {
    const res = await api.post<ApiResponse<Project>>('v1/projects', body)
    return unwrap(res)
  },
  async update(id: string, body: ProjectPatch): Promise<Project> {
    const res = await api.patch<ApiResponse<Project>>(`v1/projects/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/projects/${id}`)
  },
  async listTransactions(id: string, page = 1, limit = 20): Promise<Paginated<Transaction, TransactionSummary>> {
    const res = await api.get<PaginatedResponse<Transaction, TransactionSummary>>(`v1/projects/${id}/transactions`, {
      params: { page, limit },
    })
    return unwrapPage(res)
  },
  async listInvoices(id: string, page = 1, limit = 20): Promise<Paginated<Invoice>> {
    const res = await api.get<PaginatedResponse<Invoice>>(`v1/projects/${id}/invoices`, {
      params: { page, limit },
    })
    return unwrapPage(res)
  },
}
