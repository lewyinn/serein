import { useLocalStorage } from '@vueuse/core'
import { defineStore } from 'pinia'
import { computed } from 'vue'

import { queryClient } from '@/lib/query-client'
import type { WorkspaceId, WorkspaceKind } from '@/types/business'

/** Query yang tidak bergantung workspace bisnis; tidak perlu direset saat berpindah bisnis. */
const WORKSPACE_FREE_KEYS = new Set([
  'businesses',
  'me',
  'auth',
  'settings',
  'accounts',
  'categories',
  'notes',
  'todos',
  'calendar',
  'audit-logs',
  'claude-audit',
])

export const useWorkspaceStore = defineStore('workspace', () => {
  const current = useLocalStorage<WorkspaceId>('clario.workspace', 'all', {
    onError: () => undefined,
  })
  if (current.value === 'personal') {
    current.value = 'all'
  }

  const kind = computed<WorkspaceKind>(() => {
    const v = current.value
    if (v === 'all' || v === 'personal') return 'all'
    return 'business'
  })
  const businessId = computed(() => (kind.value === 'business' ? current.value : null))

  function setWorkspace(next: WorkspaceId) {
    if (next === current.value) return
    current.value = next
    void queryClient.resetQueries({
      predicate: (q) => !WORKSPACE_FREE_KEYS.has(String(q.queryKey[0])),
    })
  }

  return { current, kind, businessId, setWorkspace }
})
