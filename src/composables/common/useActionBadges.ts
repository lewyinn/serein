import { computed } from 'vue'

import { useCategoryBudgetsQuery } from '@/composables/category/useCategoryQueries'
import { useClaudeAuditBadgeQuery } from '@/composables/claude-audit/useClaudeAuditQueries'
import { usePermission } from '@/composables/common/usePermission'
import { useInvoicesQuery } from '@/composables/invoice/useInvoiceQueries'
import { useDueBillsQuery } from '@/composables/subscription/useSubscriptionQueries'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'

const PERSONAL_PENDING_FILTERS = { status: 'pending' as const, scope: 'personal' as const, page: 1, limit: 1 }
const BUSINESS_PENDING_FILTERS = { status: 'pending' as const, scope: 'business' as const, page: 1, limit: 1 }
const OVERDUE_FILTERS = { status: 'overdue' as const, page: 1, limit: 1 }
const BUDGET_FILTERS = { scope: 'personal' as const }

export function useActionBadges() {
  const { can } = usePermission()

  const canFinance = computed(() => can('finance.read'))
  const canInvoice = computed(() => can('invoice.read'))

  const personalPendingQuery = useTransactionsQuery(PERSONAL_PENDING_FILTERS, canFinance)
  const businessPendingQuery = useTransactionsQuery(BUSINESS_PENDING_FILTERS, canFinance)
  const overdueQuery = useInvoicesQuery(OVERDUE_FILTERS, canInvoice)
  const budgetsQuery = useCategoryBudgetsQuery(BUDGET_FILTERS, canFinance)
  const claudeBadgeQuery = useClaudeAuditBadgeQuery()

  const dueBillsQuery = useDueBillsQuery()
  // Badge langganan hanya menghitung yang terlambat atau jatuh tempo hari ini; H-N cukup tampil di daftar.
  const dueBillsCount = computed(() => (dueBillsQuery.data.value ?? []).filter((b) => b.status !== 'upcoming').length)

  const personalPendingCount = computed(() => personalPendingQuery.data.value?.pagination.total_rows ?? 0)
  const businessPendingCount = computed(() => businessPendingQuery.data.value?.pagination.total_rows ?? 0)
  const pendingCount = computed(() => personalPendingCount.value + businessPendingCount.value)
  const overdueCount = computed(() => overdueQuery.data.value?.pagination.total_rows ?? 0)
  const warningBudgetCount = computed(() => budgetsQuery.data.value?.warning_count ?? 0)
  const exceededBudgetCount = computed(() => budgetsQuery.data.value?.exceeded_count ?? 0)
  const budgetAlertCount = computed(() => warningBudgetCount.value + exceededBudgetCount.value)

  const aiDangerCount = computed(() => claudeBadgeQuery.data.value?.unreviewed_danger_count ?? 0)
  const aiOverdueSeatCount = computed(() => claudeBadgeQuery.data.value?.overdue_seat_count ?? 0)
  const aiAuditCount = computed(() => claudeBadgeQuery.data.value?.action_required_count ?? 0)

  const totalNotifCount = computed(
    () => pendingCount.value + overdueCount.value + budgetAlertCount.value + dueBillsCount.value + aiAuditCount.value,
  )

  return {
    personalPendingCount,
    businessPendingCount,
    pendingCount,
    overdueCount,
    dueBillsCount,
    warningBudgetCount,
    exceededBudgetCount,
    budgetAlertCount,
    aiDangerCount,
    aiOverdueSeatCount,
    aiAuditCount,
    totalNotifCount,
  }
}
