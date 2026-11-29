import { api, unwrap } from '@/services/http'
import type {
  CatalogService,
  CatalogServiceInput,
  Contact,
  ContactDetail,
  ContactFilters,
  ContactInput,
} from '@/types/bizops'
import type { ApiResponse } from '@/types/common'

/** Direktori klien & vendor. Daftar mengikuti workspace aktif (header X-Serein-Workspace). */
export const contactService = {
  async list(filters: ContactFilters = {}): Promise<Contact[]> {
    return unwrap(await api.get<ApiResponse<Contact[]>>('v1/business-contacts', { params: filters })) ?? []
  },
  async get(id: string): Promise<ContactDetail> {
    return unwrap(await api.get<ApiResponse<ContactDetail>>(`v1/business-contacts/${id}`))
  },
  async create(body: ContactInput): Promise<Contact> {
    return unwrap(await api.post<ApiResponse<Contact>>('v1/business-contacts', body))
  },
  async replace(id: string, body: ContactInput): Promise<Contact> {
    return unwrap(await api.put<ApiResponse<Contact>>(`v1/business-contacts/${id}`, body))
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/business-contacts/${id}`)
  },
}

/** Katalog layanan (rate card) per bisnis. */
export const catalogService = {
  async list(params: { q?: string; include_archived?: boolean } = {}): Promise<CatalogService[]> {
    return unwrap(await api.get<ApiResponse<CatalogService[]>>('v1/business-services', { params })) ?? []
  },
  async create(body: CatalogServiceInput): Promise<CatalogService> {
    return unwrap(await api.post<ApiResponse<CatalogService>>('v1/business-services', body))
  },
  async replace(id: string, body: CatalogServiceInput): Promise<CatalogService> {
    return unwrap(await api.put<ApiResponse<CatalogService>>(`v1/business-services/${id}`, body))
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/business-services/${id}`)
  },
}
