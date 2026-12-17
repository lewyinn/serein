<script setup lang="ts">
import {
  PhArrowDownLeft,
  PhArrowsClockwise,
  PhArrowUpRight,
  PhCalendarDots,
  PhChartPieSlice,
  PhReceipt,
  PhStack,
  PhTimer,
  PhUser,
} from '@phosphor-icons/vue'
import { useQueryClient } from '@tanstack/vue-query'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BudgetProgressCard from '@/components/domain/category/BudgetProgressCard.vue'
import ActionPanel, { type ActionItem } from '@/components/domain/dashboard/ActionPanel.vue'
import BalanceHero from '@/components/domain/dashboard/BalanceHero.vue'
import BusinessAccountsCard from '@/components/domain/dashboard/BusinessAccountsCard.vue'
import RecurringCashflowCard from '@/components/domain/dashboard/RecurringCashflowCard.vue'
import CashflowChart from '@/components/domain/dashboard/CashflowChart.vue'
import CategoryDonut from '@/components/domain/dashboard/CategoryDonut.vue'
import MonthlyTrendChart from '@/components/domain/dashboard/MonthlyTrendChart.vue'
import PendingConfirmCard from '@/components/domain/dashboard/PendingConfirmCard.vue'
import RevenueBarChart from '@/components/domain/dashboard/RevenueBarChart.vue'
import UnpaidInvoicesTable from '@/components/domain/dashboard/UnpaidInvoicesTable.vue'
import UpcomingSchedulesTable from '@/components/domain/dashboard/UpcomingSchedulesTable.vue'
import DueBillsCard from '@/components/domain/subscription/DueBillsCard.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { useAccountsQuery, useSeparatedAccounts } from '@/composables/account/useAccountQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { categoryKeys, useCategoryBudgetsQuery } from '@/composables/category/useCategoryQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import {
  dashboardKeys,
  useCashflowProjectionQuery,
  useDashboardQuery,
} from '@/composables/dashboard/useDashboardQueries'
import { formatDate, greeting, periodRange, toApiDate, type PeriodPreset } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import { useAuthStore } from '@/stores/auth'
import type { CashflowHorizon, CashflowProjection, Dashboard, DashboardScope, PeriodKey } from '@/types/dashboard'

const route = useRoute()
const router = useRouter()
const qc = useQueryClient()
const auth = useAuthStore()
const { can } = usePermission()
const toast = useAppToast()

// Mode dashboard terpisah tegas: /dashboard -> Keuangan Pribadi (personal), /dashboard/business -> Keuangan Bisnis (business).
const ws = useWorkspace()
const separatedAccounts = useSeparatedAccounts()
const isBusinessMode = computed(() => route.path.startsWith('/dashboard/business'))
const scope = computed<DashboardScope>(() => (isBusinessMode.value ? 'business' : 'personal'))
const workspaceLabel = computed(() => {
  if (!isBusinessMode.value) return 'Keuangan Pribadi'
  if (ws.kind.value === 'business') return ws.activeBusiness.value?.name ?? 'Bisnis'
  return 'Semua Bisnis'
})

onMounted(() => {
  const legacy = route.params.scope
  if (legacy === 'personal') void router.replace('/dashboard')
  else if (legacy === 'business') void router.replace('/dashboard/business')
})

const period = ref<PeriodKey>('this_month')
const periodOptions: Array<{ label: string; value: PeriodKey }> = [
  { label: 'Bulan ini', value: 'this_month' },
  { label: 'Bulan lalu', value: 'last_month' },
  { label: '3 bulan', value: 'last_3_months' },
  { label: 'Tahun ini', value: 'this_year' },
  { label: 'Kustom', value: 'custom' },
]
const customRange = ref<Date[] | null>(null)
watch(period, (p) => {
  if (p === 'custom' && !customRange.value?.length) {
    const now = new Date()
    customRange.value = [new Date(now.getFullYear(), now.getMonth(), 1), now]
  }
})

const filters = computed(() => {
  let range: { from: string; to: string }
  if (period.value === 'custom' && customRange.value?.[0]) {
    const [start, end] = customRange.value
    range = { from: toApiDate(start), to: toApiDate(end ?? start) }
  } else {
    range = periodRange(period.value === 'custom' ? 'this_month' : (period.value as PeriodPreset))
  }
  return range
})

const horizon = ref<CashflowHorizon>(30)
const horizonOptions = [
  { label: '30 hari', value: 30 },
  { label: '60 hari', value: 60 },
  { label: '90 hari', value: 90 },
]

const dashboardQuery = useDashboardQuery(scope, filters)
const cashflowQuery = useCashflowProjectionQuery(scope, horizon)
const budgetFilters = computed(() => ({
  month: (filters.value.to ?? filters.value.from ?? '').slice(0, 7) || undefined,
  scope: scope.value,
}))
const budgetsQuery = useCategoryBudgetsQuery(budgetFilters)
const budgetSummary = computed(() => budgetsQuery.data.value ?? null)

const data = computed<Dashboard>(() => dashboardQuery.data.value ?? {
  scope: scope.value,
  from: filters.value.from,
  to: filters.value.to,
  summary: {
    income: 0,
    expense: 0,
    net: 0,
    prev_income: 0,
    prev_expense: 0,
    prev_net: 0,
    income_delta_pct: null,
    expense_delta_pct: null,
    net_delta_pct: null,
  },
  sparklines: [],
  monthly_trend: [],
  expense_by_category: [],
  recent_transactions: [],
  upcoming: [],
  pending_count: 0,
})

const cashflowData = computed<CashflowProjection>(() => cashflowQuery.data.value ?? {
  scope: scope.value,
  horizon_days: horizon.value,
  start_balance: 0,
  safe_threshold: 1000000,
  days: [],
  breaches: [],
})

async function refresh() {
  await Promise.all([
    qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    qc.invalidateQueries({ queryKey: categoryKeys.budgets() }),
  ])
  toast.info('Data dashboard diperbarui')
}

const firstName = computed(() => auth.user?.name?.trim().split(/\s+/)[0] ?? '')
const subtitle = computed(() => {
  const parts: string[] = []
  const pending = data.value.pending_count ?? 0
  const overdue = data.value.business_extras?.receivables.overdue_count ?? 0
  if (pending) parts.push(`${pending} transaksi menunggu konfirmasi`)
  if (overdue) parts.push(`${overdue} invoice jatuh tempo`)
  return parts.join(', ') || 'Semua tercatat rapi.'
})
usePageHeader(() => `${greeting()}${firstName.value ? `, ${firstName.value}` : ''}`, subtitle)

const spark = (key: 'income' | 'expense' | 'net') => data.value.sparklines.map((p) => p[key])
const showInvoices = computed(() => isBusinessMode.value && can('invoice.read'))

// Kartu saldo: akun yang relevan untuk dashboard ini. Pada mode rekening gabung semua akun dipakai bersama.
const accountsQuery = useAccountsQuery(false, { allWorkspaces: true })
const heroAccounts = computed(() => {
  const all = accountsQuery.data.value ?? []
  if (!separatedAccounts.value) return all
  if (!isBusinessMode.value) return all.filter((a) => a.usage_scope !== 'business')
  const bizId = ws.kind.value === 'business' ? ws.businessId.value : null
  return all.filter((a) =>
    a.usage_scope === 'business' ? !bizId || !a.business_id || a.business_id === bizId : a.usage_scope !== 'personal',
  )
})
const heroTitle = computed(() => {
  if (!separatedAccounts.value) return 'Saldo semua akun'
  return isBusinessMode.value ? 'Saldo rekening bisnis' : 'Saldo rekening pribadi'
})
const periodLabel = computed(() => {
  if (period.value === 'custom') {
    const [start, end] = customRange.value ?? []
    if (start) {
      const fromText = formatDate(toApiDate(start))
      const toText = formatDate(toApiDate(end ?? start))
      return fromText === toText ? fromText : `${fromText} - ${toText}`
    }
    return 'rentang terpilih'
  }
  return (periodOptions.find((o) => o.value === period.value)?.label ?? '').toLowerCase()
})

const actionItems = computed<ActionItem[]>(() => {
  const items: ActionItem[] = []
  const pending = data.value.pending_count ?? 0
  if (pending) {
    items.push({
      key: 'pending',
      icon: PhTimer,
      label: `${pending} transaksi menunggu konfirmasi`,
      detail: 'Dari jadwal rutin',
      to: isBusinessMode.value ? '/dashboard/business/transactions/pending' : '/dashboard/transactions/pending',
    })
  }
  const receivables = data.value.business_extras?.receivables
  if (showInvoices.value && receivables?.overdue_count) {
    items.push({
      key: 'overdue',
      icon: PhReceipt,
      label: `${receivables.overdue_count} invoice terlambat dibayar`,
      detail: formatRupiah(receivables.overdue_total),
      to: '/dashboard/invoices',
    })
  }
  const exceeded = budgetSummary.value?.exceeded_count ?? 0
  if (exceeded) {
    items.push({
      key: 'budget',
      icon: PhChartPieSlice,
      label: `${exceeded} budget melewati batas`,
      detail: 'Bulan ini',
      to: '/dashboard/categories',
    })
  }
  return items
})

function openTransactions(extra: Record<string, string>) {
  const query: Record<string, string> = { from: filters.value.from ?? '', to: filters.value.to ?? '', ...extra }
  const targetPath = isBusinessMode.value ? '/dashboard/business/transactions' : '/dashboard/transactions'
  void router.push({ path: targetPath, query })
}
// Saat melihat Semua Bisnis di Dashboard Bisnis: tampilkan juga grafik perbandingan pendapatan per bisnis.
const showRevenueByBusiness = computed(() => isBusinessMode.value && ws.kind.value === 'all')
function openBusinessRevenue(businessId: string) {
  if (businessId && ws.businesses.value.some((b) => b.id === businessId)) ws.setWorkspace(businessId)
  openTransactions({ kind: 'income' })
}
function openMonth(month: string, kind: 'income' | 'expense') {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y ?? 0, m ?? 1, 0).getDate()
  openTransactions({ kind, from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` })
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="flex items-center gap-2 text-label text-secondary">
        <span
          v-if="isBusinessMode && ws.kind.value === 'business'"
          class="size-2.5 rounded-full bg-accent"
          :style="ws.activeBusiness.value?.color ? { backgroundColor: ws.activeBusiness.value.color } : undefined"
          aria-hidden="true"
        />
        <PhStack v-else-if="isBusinessMode" class="size-4 text-tertiary" aria-hidden="true" />
        <PhUser v-else class="size-4 text-tertiary" aria-hidden="true" />
        <span class="font-semibold text-ink">{{ workspaceLabel }}</span>
        <span v-if="isBusinessMode" class="text-tertiary">ganti workspace bisnis di sidebar</span>
        <span v-else class="text-tertiary">terpisah dari keuangan bisnis</span>
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <Select v-model="period" :options="periodOptions" option-label="label" option-value="value" class="w-36" aria-label="Periode">
          <template #dropdownicon><PhCalendarDots class="size-4" aria-hidden="true" /></template>
        </Select>
        <DatePicker
          v-if="period === 'custom'"
          v-model="customRange"
          selection-mode="range"
          :manual-input="false"
          date-format="d M yy"
          placeholder="Pilih rentang"
          class="w-full sm:w-56"
          aria-label="Rentang tanggal"
        />
        <Button severity="secondary" outlined aria-label="Muat ulang data" @click="refresh">
          <template #icon><PhArrowsClockwise class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-12">
      <div class="min-w-0 xl:col-span-8">
        <BalanceHero
          :title="heroTitle"
          :accounts="heroAccounts"
          :net="data.summary.net"
          :period-label="periodLabel"
          :loading="accountsQuery.isPending.value"
        />
      </div>
      <div class="min-w-0 xl:col-span-4">
        <ActionPanel :items="actionItems" />
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <a href="#" class="block h-full rounded-card" aria-label="Lihat transaksi pemasukan" @click.prevent="openTransactions({ kind: 'income' })">
        <StatCard label="Pemasukan" :icon="PhArrowDownLeft" tone="income" :value="data.summary.income" :delta-pct="data.summary.income_delta_pct" :trend="spark('income')" trend-color="--income" />
      </a>
      <a href="#" class="block h-full rounded-card" aria-label="Lihat transaksi pengeluaran" @click.prevent="openTransactions({ kind: 'expense' })">
        <StatCard label="Pengeluaran" :icon="PhArrowUpRight" tone="expense" :value="data.summary.expense" :delta-pct="data.summary.expense_delta_pct" delta-inverse :trend="spark('expense')" trend-color="--expense" />
      </a>
      <StatCard label="Rata-rata harian" :icon="PhCalendarDots" :value="data.avg_daily_expense ?? null" hint="Pengeluaran per hari" />
    </div>

    <div class="grid gap-4 xl:grid-cols-12">
      <section class="min-w-0 rounded-card border border-border bg-surface p-5 xl:col-span-7" aria-labelledby="cf-title">
        <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="cf-title" class="text-h2">Proyeksi Arus Kas</h2>
            <p class="text-caption text-tertiary">
              {{ scope === 'overview' ? `Saldo harian ${horizon} hari ke depan` : `Arus kas bersih kumulatif ${horizon} hari ke depan` }}
            </p>
          </div>
          <SelectButton v-model="horizon" :options="horizonOptions" option-label="label" option-value="value" :allow-empty="false" aria-label="Horizon proyeksi" />
        </div>
        <CashflowChart :projection="cashflowData" />
      </section>

      <section class="min-w-0 rounded-card border border-border bg-surface p-5 xl:col-span-5" aria-labelledby="cat-title">
        <h2 id="cat-title" class="mb-4 text-h2">Pengeluaran per Kategori</h2>
        <p v-if="!data.expense_by_category.length" class="text-label text-tertiary">Belum ada pengeluaran di periode ini.</p>
        <CategoryDonut
          v-else
          :items="data.expense_by_category"
          :total="data.summary.expense"
          @select="(id) => openTransactions({ kind: 'expense', category_id: id })"
        />
      </section>
    </div>

    <section
      v-if="budgetSummary && budgetSummary.items.length"
      class="min-w-0 rounded-card border border-border bg-surface p-5"
      aria-labelledby="dash-budget-title"
    >
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="dash-budget-title" class="text-h2">Budget Bulanan</h2>
          <p class="num text-caption text-tertiary">
            Terpakai {{ formatRupiah(budgetSummary.total_spent) }} dari {{ formatRupiah(budgetSummary.total_budget) }}
            <span v-if="budgetSummary.exceeded_count">, {{ budgetSummary.exceeded_count }} melewati batas</span>
            <span v-if="budgetSummary.warning_count">, {{ budgetSummary.warning_count }} hampir penuh</span>
          </p>
        </div>
        <RouterLink to="/dashboard/categories" class="shrink-0 rounded-control text-label text-secondary hover:text-ink">
          Atur budget
        </RouterLink>
      </div>
      <BudgetProgressCard
        :items="budgetSummary.items"
        :max-items="4"
        clickable
        @select="(item) => openTransactions({ kind: 'expense', category_id: item.category_id, from: budgetSummary?.from ?? '', to: budgetSummary?.to ?? '' })"
      />
    </section>

    <section class="min-w-0 rounded-card border border-border bg-surface p-5" aria-labelledby="trend-title">
      <h2 id="trend-title" class="text-h2">Tren 12 bulan</h2>
      <p class="mb-4 text-caption text-tertiary">Pemasukan vs pengeluaran per bulan</p>
      <MonthlyTrendChart v-if="data.monthly_trend.length" :points="data.monthly_trend" @select="openMonth" />
      <p v-else class="text-label text-tertiary">Belum ada data.</p>
    </section>

    <div v-if="scope !== 'personal' && data.business_extras" :class="['grid gap-4', showRevenueByBusiness && 'lg:grid-cols-2']">
      <section class="min-w-0 rounded-card border border-border bg-surface p-5" aria-labelledby="rev-project-title">
        <h2 id="rev-project-title" class="mb-4 text-h2">Pendapatan per project</h2>
        <RevenueBarChart
          v-if="data.business_extras.revenue_by_project.length"
          title="Pendapatan per project"
          :items="data.business_extras.revenue_by_project.map((r) => ({ key: r.project_id ?? r.project_name, label: r.project_name || 'Tanpa project', amount: r.amount }))"
          @select="(key) => openTransactions({ kind: 'income', project_id: key })"
        />
        <p v-else class="text-label text-tertiary">Belum ada pemasukan yang ditautkan ke project.</p>
      </section>
      <section v-if="showRevenueByBusiness" class="min-w-0 rounded-card border border-border bg-surface p-5" aria-labelledby="rev-biz-title">
        <h2 id="rev-biz-title" class="mb-4 text-h2">Pendapatan per bisnis</h2>
        <RevenueBarChart
          v-if="data.business_extras.revenue_by_business_name.length"
          title="Pendapatan per bisnis"
          :items="data.business_extras.revenue_by_business_name.map((r) => ({ key: r.business_id ?? '', label: r.business_name || 'Tanpa bisnis', amount: r.amount }))"
          @select="openBusinessRevenue"
        />
        <p v-else class="text-label text-tertiary">Belum ada pemasukan bisnis.</p>
      </section>
    </div>

    <div class="grid gap-4 xl:grid-cols-12">
      <section class="min-w-0 rounded-panel border border-border bg-surface p-5 shadow-xs xl:col-span-7" aria-labelledby="recent-tx-title">
        <div class="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 id="recent-tx-title" class="text-h2 font-bold text-ink">Transaksi Terbaru</h2>
            <p class="text-caption text-tertiary">5 aktivitas terakhir pada periode ini</p>
          </div>
          <RouterLink
            :to="isBusinessMode ? '/dashboard/business/transactions' : '/dashboard/transactions'"
            class="shrink-0 rounded-control text-label font-semibold text-accent hover:text-accent-hover"
          >
            Lihat semua
          </RouterLink>
        </div>

        <ul v-if="data.recent_transactions.length" class="divide-y divide-border">
          <li
            v-for="tx in data.recent_transactions.slice(0, 5)"
            :key="tx.id"
            class="flex items-center gap-3 py-3"
          >
            <span
              :class="[
                'flex size-9 shrink-0 items-center justify-center rounded-control',
                tx.kind === 'income'
                  ? 'bg-income-soft text-income'
                  : tx.kind === 'expense'
                    ? 'bg-expense-soft text-expense'
                    : 'bg-accent-soft text-accent',
              ]"
            >
              <PhArrowDownLeft v-if="tx.kind === 'income'" class="size-4" aria-hidden="true" />
              <PhArrowUpRight v-else class="size-4" aria-hidden="true" />
            </span>
            <div class="flex min-w-0 flex-1 flex-col">
              <span class="truncate text-label font-semibold text-ink">{{ tx.description || tx.category_name || 'Transaksi' }}</span>
              <span class="truncate text-caption text-tertiary">{{ tx.account_name }}, {{ tx.occurred_on }}</span>
            </div>
            <span
              v-if="tx.scope"
              :class="[
                'hidden shrink-0 rounded-md px-2 py-0.5 text-caption font-semibold sm:inline-flex',
                tx.scope === 'business' ? 'bg-accent-soft text-accent' : 'bg-surface-muted text-secondary',
              ]"
            >
              {{ tx.scope === 'business' ? 'Bisnis' : 'Pribadi' }}
            </span>
            <span
              :class="[
                'num shrink-0 font-mono text-label font-bold',
                tx.kind === 'income' ? 'text-income' : tx.kind === 'expense' ? 'text-expense' : 'text-ink',
              ]"
            >
              {{ tx.kind === 'income' ? '+' : tx.kind === 'expense' ? '-' : '' }}{{ formatRupiah(tx.amount) }}
            </span>
          </li>
        </ul>
        <p v-else class="py-6 text-label text-tertiary">Belum ada transaksi di periode ini.</p>
      </section>

      <div class="flex min-w-0 flex-col gap-4 xl:col-span-5">
        <section class="min-w-0 rounded-panel border border-border bg-surface p-5 shadow-xs" aria-labelledby="bottom-title">
          <div class="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 id="bottom-title" class="text-h2 font-bold text-ink">{{ showInvoices ? 'Invoice belum lunas' : 'Jadwal Mendatang' }}</h2>
              <p v-if="showInvoices && data.business_extras" class="num text-caption text-tertiary">
                {{ data.business_extras.receivables.count }} invoice, piutang {{ formatRupiah(data.business_extras.receivables.total) }}
              </p>
              <p v-else-if="!showInvoices" class="text-caption text-tertiary">7 hari ke depan</p>
            </div>
            <RouterLink :to="showInvoices ? '/dashboard/invoices' : '/dashboard/schedules'" class="shrink-0 rounded-control text-label font-semibold text-accent hover:text-accent-hover">
              Kelola
            </RouterLink>
          </div>
          <UnpaidInvoicesTable v-if="showInvoices" />
          <UpcomingSchedulesTable v-else :items="data.upcoming ?? []" />
        </section>

        <DueBillsCard
          v-if="scope === 'business'"
          :limit="4"
          hide-when-empty
          @open="(id) => router.push({ path: '/dashboard/subscriptions', query: { open: id } })"
        />
        <div v-if="isBusinessMode" class="rounded-panel border border-border bg-surface p-5 shadow-xs">
          <RecurringCashflowCard />
        </div>
        <div v-if="isBusinessMode && separatedAccounts" class="rounded-panel border border-border bg-surface p-5 shadow-xs">
          <BusinessAccountsCard :business-id="ws.kind.value === 'business' ? ws.businessId.value : null" />
        </div>
        <div class="rounded-panel border border-border bg-surface p-5 shadow-xs">
          <PendingConfirmCard :scope="isBusinessMode ? 'business' : 'personal'" />
        </div>
      </div>
    </div>
  </div>
</template>
