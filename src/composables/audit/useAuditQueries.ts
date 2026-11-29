import { useQuery } from '@tanstack/vue-query'
import { computed, type Ref } from 'vue'

import { auditService } from '@/services/audit.service'
import type { AuditLogFilters } from '@/types/audit'

export const auditKeys = {
  all: ['audit-logs'] as const,
  list: (filters: AuditLogFilters) => [...auditKeys.all, 'list', filters] as const,
}

export function useAuditLogsQuery(filters: Ref<AuditLogFilters>) {
  return useQuery({
    queryKey: computed(() => auditKeys.list(filters.value)),
    queryFn: () => auditService.list(filters.value),
  })
}
