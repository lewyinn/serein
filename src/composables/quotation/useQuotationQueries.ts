import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { quotationService } from '@/services/quotation.service'
import { useAuthStore } from '@/stores/auth'
import type { QuotationFilters } from '@/types/quotation'

export const quotationKeys = {
  all: ['quotations'] as const,
  lists: () => [...quotationKeys.all, 'list'] as const,
  list: (filters?: QuotationFilters) => [...quotationKeys.lists(), filters ?? {}] as const,
  details: () => [...quotationKeys.all, 'detail'] as const,
  detail: (id: string) => [...quotationKeys.details(), id] as const,
  public: (token: string) => ['public-quotation', token] as const,
}

export function useQuotationsQuery(filters?: MaybeRefOrGetter<QuotationFilters | undefined>) {
  const auth = useAuthStore()
  const filterVal = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => quotationKeys.list(filterVal.value)),
    queryFn: () => quotationService.list(filterVal.value),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useQuotationQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => quotationKeys.detail(idVal.value ?? '')),
    queryFn: () => quotationService.get(idVal.value!),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

export function usePublicQuotationQuery(token: MaybeRefOrGetter<string>) {
  const tokenVal = computed(() => toValue(token))
  return useQuery({
    queryKey: computed(() => quotationKeys.public(tokenVal.value)),
    queryFn: () => quotationService.getPublic(tokenVal.value),
    enabled: computed(() => !!tokenVal.value),
  })
}
