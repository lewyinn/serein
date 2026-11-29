<script setup lang="ts">
import { PhPlus, PhWallet } from '@phosphor-icons/vue'
import { subDays } from 'date-fns'
import Button from 'primevue/button'
import Panel from 'primevue/panel'
import { computed, ref } from 'vue'

import AccountCard from '@/components/domain/account/AccountCard.vue'
import AccountFormDialog from '@/components/domain/account/AccountFormDialog.vue'
import ReconcileAccountDialog from '@/components/domain/account/ReconcileAccountDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { useDeleteAccountMutation, useUpdateAccountMutation } from '@/composables/account/useAccountMutations'
import { useAccountsQuery, useSeparatedAccounts } from '@/composables/account/useAccountQueries'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import { toApiDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Account } from '@/types/account'
import type { Money } from '@/types/common'
import type { Transaction } from '@/types/transaction'

const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()
const toast = useAppToast()

// Halaman kelola akun selalu menampilkan semua akun, apa pun workspace aktifnya.
const accountsQuery = useAccountsQuery(undefined, { allWorkspaces: true })
const separated = useSeparatedAccounts()
const updateMut = useUpdateAccountMutation()
const deleteMut = useDeleteAccountMutation()

const trendFilters = computed(() => ({
  status: 'posted' as const,
  from: toApiDate(subDays(new Date(), 30)),
  to: toApiDate(new Date()),
  limit: 200,
  all_workspaces: true,
}))
const recentTxQuery = useTransactionsQuery(trendFilters)

const allAccounts = computed(() => accountsQuery.data.value ?? [])
const recentTransactions = computed(() => recentTxQuery.data.value?.data ?? [])

const showArchived = ref(false)
const list = computed(() => allAccounts.value.filter((a) => !a.archived_at))
const archivedList = computed(() => allAccounts.value.filter((a) => !!a.archived_at))
const netWorth = computed(() => list.value.reduce((sum, a) => sum + a.current_balance, 0))

usePageHeader('Akun', () => `Total bersih ${formatRupiah(netWorth.value)}`)

function effectOn(
  accountId: string,
  t: Pick<Transaction, 'kind' | 'amount' | 'transfer_fee' | 'account_id' | 'to_account_id' | 'status'>,
): Money {
  if (t.status !== 'posted') return 0
  if (t.kind === 'income') return t.account_id === accountId ? t.amount : 0
  if (t.kind === 'expense') return t.account_id === accountId ? -t.amount : 0
  if (t.account_id === accountId) return -(t.amount + (t.transfer_fee ?? 0))
  if (t.to_account_id === accountId) return t.amount
  return 0
}

function dailyBalances(
  accountId: string,
  currentBalance: Money,
  transactions: Transaction[],
  days = 30,
  today: Date = new Date(),
): Money[] {
  const effectByDate = new Map<string, Money>()
  for (const t of transactions) {
    const delta = effectOn(accountId, t)
    if (delta) effectByDate.set(t.occurred_on, (effectByDate.get(t.occurred_on) ?? 0) + delta)
  }
  const result: Money[] = []
  let balance = currentBalance
  for (let i = 0; i < days; i++) {
    const date = toApiDate(subDays(today, i))
    result.push(balance)
    balance -= effectByDate.get(date) ?? 0
  }
  return result.reverse()
}

const trends = computed(() => {
  return new Map(list.value.map((a) => [a.id, dailyBalances(a.id, a.current_balance, recentTransactions.value, 30)]))
})

const dialogOpen = ref(false)
const editing = ref<Account | null>(null)
const reconcileOpen = ref(false)
const reconciling = ref<Account | null>(null)
function openCreate() {
  editing.value = null
  dialogOpen.value = true
}
function openEdit(a: Account) {
  editing.value = a
  dialogOpen.value = true
}
function openReconcile(a: Account) {
  reconciling.value = a
  reconcileOpen.value = true
}
function onSaved(_saved: Account) {}

async function archive(a: Account) {
  const ok = await ask({
    header: `Arsipkan ${a.name}?`,
    message: 'Akun disembunyikan dari pilihan form dan total. Riwayat transaksinya tetap ada dan bisa dipulihkan kapan saja.',
    acceptLabel: 'Arsipkan',
  })
  if (!ok) return
  await updateMut.mutateAsync({ id: a.id, body: { archived: true } })
  toast.success(`${a.name} diarsipkan`)
}
async function restore(a: Account) {
  await updateMut.mutateAsync({ id: a.id, body: { archived: false } })
  toast.success(`${a.name} dipulihkan`)
}
async function destroy(a: Account) {
  const ok = await ask({
    header: `Hapus ${a.name} permanen?`,
    message: 'Hanya bisa bila akun belum punya transaksi. Tindakan ini tidak bisa dibatalkan.',
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(a.id)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-secondary">
        {{ list.length }} akun aktif. Saldo dihitung dari transaksi yang sudah tercatat.
        <span v-if="separated">Rekening dipisah per workspace, atur di Pengaturan → Keuangan.</span>
      </p>
      <Button v-if="canWrite" label="Tambah akun" @click="openCreate">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <EmptyState
      v-if="!list.length"
      :icon="PhWallet"
      title="Belum ada akun"
      description="Tambahkan rekening, dompet, atau e-wallet supaya saldo bisa dilacak."
      :action-label="canWrite ? 'Tambah akun' : undefined"
      @action="openCreate"
    />

    <ul v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <li v-for="a in list" :key="a.id" class="min-w-0">
        <AccountCard
          :account="a"
          :trend="trends.get(a.id)"
          :can-write="canWrite"
          :show-usage="separated"
          @edit="openEdit(a)"
          @reconcile="openReconcile(a)"
          @archive="archive(a)"
        />
      </li>
    </ul>

    <Panel header="Akun diarsipkan" toggleable :collapsed="!showArchived" @update:collapsed="showArchived = !$event">
      <p v-if="!archivedList.length" class="text-label text-tertiary">Tidak ada akun yang diarsipkan.</p>
      <ul v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <li v-for="a in archivedList" :key="a.id" class="min-w-0">
          <AccountCard :account="a" :can-write="canWrite" :show-usage="separated" @restore="restore(a)" @remove="destroy(a)" />
        </li>
      </ul>
    </Panel>

    <AccountFormDialog v-model:visible="dialogOpen" :account="editing" @saved="onSaved" />
    <ReconcileAccountDialog v-model:visible="reconcileOpen" :account="reconciling" />
  </div>
</template>
