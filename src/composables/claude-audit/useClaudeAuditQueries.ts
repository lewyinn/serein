import { useQuery } from '@tanstack/vue-query'
import { computed, toValue, type MaybeRefOrGetter } from 'vue'

import { usePermission } from '@/composables/common/usePermission'
import { claudeAuditService } from '@/services/claude-audit.service'
import { useAuthStore } from '@/stores/auth'
import type { ClaudeConversationQuery, ClaudeOverviewQuery } from '@/types/claude-audit'

export const claudeAuditKeys = {
  all: ['claude-audit'] as const,
  badge: () => [...claudeAuditKeys.all, 'badge'] as const,
  overview: (params?: ClaudeOverviewQuery) => [...claudeAuditKeys.all, 'overview', params ?? {}] as const,
  conversations: (params: ClaudeConversationQuery) => [...claudeAuditKeys.all, 'conversations', params] as const,
  detail: (uuid: string) => [...claudeAuditKeys.all, 'detail', uuid] as const,
}

function useAuditEnabled() {
  const auth = useAuthStore()
  const { can } = usePermission()
  return computed(() => auth.isAuthenticated && can('audit.read'))
}

export function useClaudeAuditBadgeQuery() {
  const enabled = useAuditEnabled()
  return useQuery({
    queryKey: claudeAuditKeys.badge(),
    queryFn: () => claudeAuditService.badge(),
    enabled,
    refetchInterval: 10 * 60 * 1000,
  })
}

export function useClaudeAuditOverviewQuery(params?: MaybeRefOrGetter<ClaudeOverviewQuery | undefined>) {
  const enabled = useAuditEnabled()
  const resolved = computed(() => toValue(params))
  return useQuery({
    queryKey: computed(() => claudeAuditKeys.overview(resolved.value)),
    queryFn: () => claudeAuditService.overview(resolved.value),
    enabled,
  })
}

export function useClaudeAuditConversationsQuery(params: MaybeRefOrGetter<ClaudeConversationQuery>) {
  const enabled = useAuditEnabled()
  const resolved = computed(() => toValue(params))
  return useQuery({
    queryKey: computed(() => claudeAuditKeys.conversations(resolved.value)),
    queryFn: () => claudeAuditService.listConversations(resolved.value),
    enabled,
  })
}

export function useClaudeAuditConversationDetailQuery(uuid: MaybeRefOrGetter<string | null>) {
  const enabled = useAuditEnabled()
  const target = computed(() => toValue(uuid) ?? '')
  return useQuery({
    queryKey: computed(() => claudeAuditKeys.detail(target.value)),
    queryFn: () => claudeAuditService.getConversation(target.value),
    enabled: computed(() => enabled.value && Boolean(target.value)),
  })
}
