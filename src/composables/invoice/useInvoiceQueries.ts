import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { invoiceService } from '@/services/invoice.service'
import { useAuthStore } from '@/stores/auth'
import type { InvoiceFilters } from '@/types/invoice'

export const invoiceKeys = {
  all: ['invoices'] as const,
  lists: () => [...invoiceKeys.all, 'list'] as const,
  list: (filters?: InvoiceFilters) => [...invoiceKeys.lists(), filters ?? {}] as const,
  details: () => [...invoiceKeys.all, 'detail'] as const,
  detail: (id: string) => [...invoiceKeys.details(), id] as const,
  issuers: (q?: string) => [...invoiceKeys.all, 'issuer-profiles', q ?? ''] as const,
  customers: (q?: string) => [...invoiceKeys.all, 'customer-profiles', q ?? ''] as const,
  public: (token: string) => ['public-invoice', token] as const,
}

export function useInvoicesQuery(
  filters?: MaybeRefOrGetter<InvoiceFilters | undefined>,
  enabled?: MaybeRefOrGetter<boolean>,
) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  const gateVal = computed(() => (enabled === undefined ? true : Boolean(toValue(enabled))))
  return useQuery({
    queryKey: computed(() => invoiceKeys.list(filterVal.value)),
    queryFn: () => invoiceService.list(filterVal.value),
    enabled: computed(() => auth.isAuthenticated && gateVal.value),
  })
}

export function useInvoiceQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => invoiceKeys.detail(idVal.value ?? '')),
    queryFn: () => invoiceService.get(idVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function useIssuerProfilesQuery(q?: MaybeRefOrGetter<string | undefined>) {
  const auth = useAuthStore()
  const qVal = computed(() => toValue(q))
  return useQuery({
    queryKey: computed(() => invoiceKeys.issuers(qVal.value)),
    queryFn: () => invoiceService.listIssuerProfiles(qVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useCustomerProfilesQuery(q?: MaybeRefOrGetter<string | undefined>) {
  const auth = useAuthStore()
  const qVal = computed(() => toValue(q))
  return useQuery({
    queryKey: computed(() => invoiceKeys.customers(qVal.value)),
    queryFn: () => invoiceService.listCustomerProfiles(qVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function usePublicInvoiceQuery(token: MaybeRefOrGetter<string>) {
  const tokenVal = computed(() => toValue(token))
  return useQuery({
    queryKey: computed(() => invoiceKeys.public(tokenVal.value)),
    queryFn: () => invoiceService.getPublic(tokenVal.value),
    enabled: computed(() => !!tokenVal.value),
  })
}
