import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'
import { accountService } from '@/services/account.service'
import { useAuthStore } from '@/stores/auth'
import { useWorkspaceStore } from '@/stores/workspace'

export const accountKeys = {
  all: ['accounts'] as const,
  lists: () => [...accountKeys.all, 'list'] as const,
  /** `workspace` ikut di key karena mode rekening terpisah menyaring akun per workspace. */
  list: (archived?: boolean, workspace = 'all') => [...accountKeys.lists(), { archived, workspace }] as const,
  details: () => [...accountKeys.all, 'detail'] as const,
  detail: (id: string) => [...accountKeys.details(), id] as const,
}

export function useAccountsQuery(
  archived?: MaybeRefOrGetter<boolean | undefined>,
  options: { allWorkspaces?: boolean } = {},
) {
  const auth = useAuthStore()
  const workspace = useWorkspaceStore()
  const archivedVal = computed(() => toValue(archived))
  const wsVal = computed(() => (options.allWorkspaces ? 'all' : workspace.current))
  return useQuery({
    queryKey: computed(() => accountKeys.list(archivedVal.value, wsVal.value)),
    queryFn: () => accountService.list(archivedVal.value, options.allWorkspaces),
    enabled: computed(() => auth.isAuthenticated),
  })
}

export function useAccountQuery(id: MaybeRefOrGetter<string>) {
  const auth = useAuthStore()
  const idVal = computed(() => toValue(id))
  return useQuery({
    queryKey: computed(() => accountKeys.detail(idVal.value)),
    queryFn: () => accountService.get(idVal.value),
    enabled: computed(() => auth.isAuthenticated && !!idVal.value),
  })
}

/** True bila Pengaturan → Keuangan memakai mode rekening terpisah. */
export function useSeparatedAccounts() {
  const settingsQuery = useSettingsQuery()
  return computed(() => settingsQuery.data.value?.finance.account_allocation_mode === 'separated')
}
