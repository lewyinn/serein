import { api, unwrap } from '@/services/http'
import type {
  Account,
  AccountInput,
  AccountPatch,
  ReconcileAccountInput,
  ReconcileAccountResponse,
} from '@/types/account'
import type { ApiResponse } from '@/types/common'

export const accountService = {
  /**
   * Daftar akun. Pada mode rekening terpisah server menyaring sesuai workspace;
   * `allWorkspaces` memaksa header `all` (halaman kelola Akun).
   */
  async list(archived?: boolean, allWorkspaces = false): Promise<Account[]> {
    const params = archived === undefined ? undefined : { archived }
    const res = await api.get<ApiResponse<Account[]>>('v1/accounts', {
      params,
      headers: allWorkspaces ? { 'X-Serein-Workspace': 'all' } : undefined,
    })
    return unwrap(res) ?? []
  },
  async get(id: string): Promise<Account> {
    const res = await api.get<ApiResponse<Account>>(`v1/accounts/${id}`)
    return unwrap(res)
  },
  async create(body: AccountInput): Promise<Account> {
    const res = await api.post<ApiResponse<Account>>('v1/accounts', body)
    return unwrap(res)
  },
  async update(id: string, body: AccountPatch): Promise<Account> {
    const res = await api.patch<ApiResponse<Account>>(`v1/accounts/${id}`, body)
    return unwrap(res)
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/accounts/${id}`)
  },
  async reconcile(
    id: string,
    body: ReconcileAccountInput,
    idempotencyKey?: string,
  ): Promise<ReconcileAccountResponse> {
    const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    const res = await api.post<ApiResponse<ReconcileAccountResponse>>(`v1/accounts/${id}/reconcile`, body, { headers })
    return unwrap(res)
  },
}
