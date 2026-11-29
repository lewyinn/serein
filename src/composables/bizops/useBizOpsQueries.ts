import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { catalogService, contactService } from '@/services/bizops.service'
import { useAuthStore } from '@/stores/auth'
import type { ContactFilters } from '@/types/bizops'

export const contactKeys = {
  all: ['contacts'] as const,
  list: (f: ContactFilters) => [...contactKeys.all, 'list', f] as const,
  detail: (id: string) => [...contactKeys.all, 'detail', id] as const,
}

export const catalogKeys = {
  all: ['catalog-services'] as const,
  list: (q: string, includeArchived: boolean) => [...catalogKeys.all, 'list', { q, includeArchived }] as const,
}

export function useContactsQuery(filters: MaybeRefOrGetter<ContactFilters> = {}) {
  const auth = useAuthStore()
  const { can } = usePermission()
  const f = computed(() => toValue(filters))
  return useQuery({
    queryKey: computed(() => contactKeys.list(f.value)),
    queryFn: () => contactService.list(f.value),
    enabled: computed(() => auth.isAuthenticated && can('finance.read')),
    staleTime: 60_000,
  })
}

export function useContactQuery(id: MaybeRefOrGetter<string | null | undefined>) {
  const idVal = computed(() => toValue(id) ?? '')
  return useQuery({
    queryKey: computed(() => contactKeys.detail(idVal.value)),
    queryFn: () => contactService.get(idVal.value),
    enabled: computed(() => !!idVal.value),
  })
}

/** Opsi Select kontak. kind 'client' atau 'vendor' ikut menyertakan kontak 'both'. */
export function useContactOptions(kind?: MaybeRefOrGetter<'client' | 'vendor' | undefined>) {
  const query = useContactsQuery(() => ({ kind: toValue(kind) }))
  const contacts = computed(() => query.data.value ?? [])
  const options = computed(() => contacts.value.map((c) => ({ label: c.name, value: c.id, hint: c.pic_name || c.email })))
  return { query, contacts, options }
}

export function useCatalogQuery(q: MaybeRefOrGetter<string> = '', includeArchived: MaybeRefOrGetter<boolean> = false) {
  const auth = useAuthStore()
  const { can } = usePermission()
  const qVal = computed(() => toValue(q))
  const archived = computed(() => toValue(includeArchived))
  return useQuery({
    queryKey: computed(() => catalogKeys.list(qVal.value, archived.value)),
    queryFn: () => catalogService.list({ q: qVal.value || undefined, include_archived: archived.value || undefined }),
    enabled: computed(() => auth.isAuthenticated && can('finance.read')),
    staleTime: 60_000,
  })
}
