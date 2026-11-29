import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { businessService } from '@/services/business.service'
import { useAuthStore } from '@/stores/auth'

export const businessKeys = {
  all: ['businesses'] as const,
  list: (includeArchived: boolean) => [...businessKeys.all, 'list', { includeArchived }] as const,
  detail: (id: string) => [...businessKeys.all, 'detail', id] as const,
}

export function useBusinessesQuery(includeArchived: MaybeRefOrGetter<boolean> = false) {
  const auth = useAuthStore()
  const { can } = usePermission()
  const archivedVal = computed(() => toValue(includeArchived))
  return useQuery({
    queryKey: computed(() => businessKeys.list(archivedVal.value)),
    queryFn: () => businessService.list(archivedVal.value),
    enabled: computed(() => auth.isAuthenticated && can('finance.read')),
    staleTime: 5 * 60_000,
  })
}

/** Bisnis aktif (belum diarsipkan) sebagai opsi Select. */
export function useBusinessOptions() {
  const query = useBusinessesQuery(false)
  const businesses = computed(() => (query.data.value ?? []).filter((b) => !b.archived_at))
  const options = computed(() => businesses.value.map((b) => ({ label: b.name, value: b.id, color: b.color })))
  return { query, businesses, options }
}
