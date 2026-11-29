import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { noteService } from '@/services/productivity.service'
import { useAuthStore } from '@/stores/auth'

export const noteKeys = {
  all: ['notes'] as const,
  tree: () => [...noteKeys.all, 'tree'] as const,
  search: (q: string) => [...noteKeys.all, 'search', q] as const,
  detail: (id: string) => [...noteKeys.all, 'detail', id] as const,
}

export function useNoteTreeQuery() {
  const auth = useAuthStore()
  return useQuery({
    queryKey: noteKeys.tree(),
    queryFn: () => noteService.list(),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useNoteSearchQuery(q: MaybeRefOrGetter<string>) {
  const auth = useAuthStore()
  const qVal = computed(() => toValue(q).trim())
  return useQuery({
    queryKey: computed(() => noteKeys.search(qVal.value)),
    queryFn: () => noteService.list(qVal.value),
    enabled: computed(() => auth.isAuthenticated && qVal.value.length >= 2),
  })
}

export function useNoteQuery(id: MaybeRefOrGetter<string | null>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id) ?? '')
  return useQuery({
    queryKey: computed(() => noteKeys.detail(idVal.value)),
    queryFn: () => noteService.get(idVal.value),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
    // Editor menyimpan sendiri; refetch saat fokus jendela bisa menimpa ketikan yang belum tersimpan.
    refetchOnWindowFocus: false,
  })
}
