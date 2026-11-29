import { api, unwrap } from '@/services/http'
import type { ApiResponse, DateString } from '@/types/common'
import type {
  Subscription,
  SubscriptionBill,
  SubscriptionInput,
  SubscriptionPayInput,
  SubscriptionSummary,
} from '@/types/subscription'

export const subscriptionService = {
  async list(): Promise<Subscription[]> {
    const res = await api.get<ApiResponse<Subscription[]>>('v1/subscriptions')
    return unwrap(res) ?? []
  },
  /** MRR, biaya platform per bulan, dan selisihnya untuk workspace aktif. */
  async summary(): Promise<SubscriptionSummary> {
    return unwrap(await api.get<ApiResponse<SubscriptionSummary>>('v1/subscriptions/summary'))
  },
  async get(id: string): Promise<Subscription> {
    return unwrap(await api.get<ApiResponse<Subscription>>(`v1/subscriptions/${id}`))
  },
  async create(body: SubscriptionInput): Promise<Subscription> {
    return unwrap(await api.post<ApiResponse<Subscription>>('v1/subscriptions', body))
  },
  async replace(id: string, body: SubscriptionInput): Promise<Subscription> {
    return unwrap(await api.put<ApiResponse<Subscription>>(`v1/subscriptions/${id}`, body))
  },
  async setActive(id: string, active: boolean): Promise<Subscription> {
    return unwrap(await api.patch<ApiResponse<Subscription>>(`v1/subscriptions/${id}`, { active }))
  },
  async remove(id: string): Promise<void> {
    await api.delete(`v1/subscriptions/${id}`)
  },
  async bills(id: string): Promise<SubscriptionBill[]> {
    return unwrap(await api.get<ApiResponse<SubscriptionBill[]>>(`v1/subscriptions/${id}/bills`)) ?? []
  },
  async dueBills(): Promise<SubscriptionBill[]> {
    return unwrap(await api.get<ApiResponse<SubscriptionBill[]>>('v1/subscription-bills/due')) ?? []
  },
  async pay(id: string, dueOn: DateString, body: SubscriptionPayInput): Promise<SubscriptionBill> {
    return unwrap(await api.put<ApiResponse<SubscriptionBill>>(`v1/subscriptions/${id}/bills/${dueOn}/payment`, body))
  },
  async skip(id: string, dueOn: DateString): Promise<SubscriptionBill> {
    return unwrap(await api.put<ApiResponse<SubscriptionBill>>(`v1/subscriptions/${id}/bills/${dueOn}/skip`))
  },
  async undo(id: string, dueOn: DateString): Promise<void> {
    await api.delete(`v1/subscriptions/${id}/bills/${dueOn}`)
  },
}
