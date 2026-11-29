import { storeToRefs } from 'pinia'
import { computed, watch } from 'vue'

import type { Scope } from '@/types/common'
import { useWorkspaceStore } from '@/stores/workspace'

import { useBusinessOptions } from './useBusinessQueries'

/**
 * Workspace aktif beserta data bisnisnya. Bila bisnis tersimpan sudah dihapus/diarsipkan,
 * workspace kembali ke "Semua".
 */
export function useWorkspace() {
  const store = useWorkspaceStore()
  const { current, kind, businessId } = storeToRefs(store)
  const { query, businesses, options } = useBusinessOptions()

  const activeBusiness = computed(() => businesses.value.find((b) => b.id === businessId.value) ?? null)

  watch(
    [() => current.value, businessId, () => query.isSuccess.value, businesses],
    ([cur, id, ready]) => {
      if (cur === 'personal') {
        store.setWorkspace(businesses.value[0]?.id ?? 'all')
        return
      }
      if (id && ready && !businesses.value.some((b) => b.id === id)) {
        store.setWorkspace(businesses.value[0]?.id ?? 'all')
      }
    },
    { immediate: true },
  )

  /** Nilai awal form di modul Bisnis mengikuti workspace bisnis aktif. */
  const defaultScope = computed<Scope>(() => (kind.value === 'business' ? 'business' : 'personal'))
  const defaultBusinessId = computed(() => (kind.value === 'business' ? businessId.value : (businesses.value[0]?.id ?? null)))

  return {
    current,
    kind,
    businessId,
    activeBusiness,
    businesses,
    options,
    query,
    defaultScope,
    defaultBusinessId,
    setWorkspace: store.setWorkspace,
  }
}
