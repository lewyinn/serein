<script setup lang="ts">
import { PhArrowLeft, PhPencilSimple, PhScales } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import AccountFormDialog from '@/components/domain/account/AccountFormDialog.vue'
import AccountUsageTag from '@/components/domain/account/AccountUsageTag.vue'
import ReconcileAccountDialog from '@/components/domain/account/ReconcileAccountDialog.vue'
import TransactionDrawer from '@/components/domain/transaction/TransactionDrawer.vue'
import TransactionTable from '@/components/domain/transaction/TransactionTable.vue'
import { useAccountQuery, useSeparatedAccounts } from '@/composables/account/useAccountQueries'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import { accountTypeMeta, balanceLabel } from '@/lib/accounts'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Account } from '@/types/account'

const route = useRoute()
const { can } = usePermission()
const id = computed(() => String(route.params.id ?? ''))

const LIMIT = 50
const page = ref(1)
watch(id, () => (page.value = 1))

const accountQuery = useAccountQuery(id)
const separated = useSeparatedAccounts()
const txFilters = computed(() => ({
  account_id: id.value,
  page: page.value,
  limit: LIMIT,
  all_workspaces: true,
}))
const txQuery = useTransactionsQuery(txFilters)

const a = computed(() => accountQuery.data.value ?? null)
const accountRows = computed(() => txQuery.data.value?.data ?? [])
const totalRecords = computed(() => txQuery.data.value?.pagination.total_rows ?? 0)

usePageHeader(() => a.value?.name ?? 'Akun', () => (a.value ? accountTypeMeta(a.value.type).label : ''))

const balance = computed(() => (a.value ? balanceLabel(a.value.type, a.value.current_balance) : null))
const dialogOpen = ref(false)
const reconcileOpen = ref(false)
const selectedId = ref<string | null>(null)
const selectedTx = computed(() => accountRows.value.find((item) => item.id === selectedId.value) ?? null)

function onAccountSaved(_saved: Account) {}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" to="/dashboard/accounts" label="Semua akun" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="a && can('finance.write')" class="flex flex-wrap gap-2">
        <Button v-if="!a.archived_at" label="Sesuaikan saldo" severity="secondary" outlined @click="reconcileOpen = true">
          <template #icon><PhScales class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Ubah akun" severity="secondary" outlined @click="dialogOpen = true">
          <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <Card v-if="a">
      <template #content>
        <dl class="grid gap-4 sm:grid-cols-3">
          <div class="flex min-w-0 flex-col">
            <dt class="text-caption text-tertiary">{{ balance?.label }}</dt>
            <dd class="num truncate text-stat">{{ formatRupiah(balance?.amount) }}</dd>
          </div>
          <div class="flex min-w-0 flex-col">
            <dt class="text-caption text-tertiary">Saldo awal</dt>
            <dd class="num truncate">{{ formatRupiah(a.opening_balance) }}</dd>
            <dd v-if="a.opening_date" class="text-caption text-tertiary">per {{ formatDate(a.opening_date) }}</dd>
          </div>
          <div v-if="separated" class="flex min-w-0 flex-col items-start gap-1">
            <dt class="text-caption text-tertiary">Dipakai untuk</dt>
            <dd class="max-w-full"><AccountUsageTag :account="a" /></dd>
          </div>
          <div v-if="a.notes" class="flex min-w-0 flex-col">
            <dt class="text-caption text-tertiary">Catatan</dt>
            <dd class="text-secondary">{{ a.notes }}</dd>
          </div>
        </dl>
      </template>
    </Card>

    <h2 class="text-h2">Transaksi</h2>
    <div class="min-w-0 overflow-x-auto">
      <TransactionTable
        :rows="accountRows"
        :loading="txQuery.isPending.value"
        :total-records="totalRecords"
        :page="page"
        :limit="LIMIT"
        @page="page = $event"
        @select="selectedId = $event.id"
      />
    </div>

    <AccountFormDialog v-model:visible="dialogOpen" :account="a" @saved="onAccountSaved" />
    <ReconcileAccountDialog v-model:visible="reconcileOpen" :account="a" />
    <TransactionDrawer :transaction-id="selectedId" :transaction="selectedTx" @close="selectedId = null" />
  </div>
</template>
