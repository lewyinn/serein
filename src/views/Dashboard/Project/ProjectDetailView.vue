<script setup lang="ts">
import { PhArrowLeft, PhPencilSimple, PhPlus, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import InvoiceTable from '@/components/domain/invoice/InvoiceTable.vue'
import ProjectFinanceCards from '@/components/domain/project/ProjectFinanceCards.vue'
import ProjectFormDialog from '@/components/domain/project/ProjectFormDialog.vue'
import TransactionDrawer from '@/components/domain/transaction/TransactionDrawer.vue'
import TransactionTable from '@/components/domain/transaction/TransactionTable.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useDeleteProjectMutation } from '@/composables/project/useProjectMutations'
import {
  useProjectInvoicesQuery,
  useProjectQuery,
  useProjectTransactionsQuery,
} from '@/composables/project/useProjectQueries'
import type { Project } from '@/types/project'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const ask = useAppConfirm()
const id = computed(() => String(route.params.id ?? ''))

const tab = ref<'invoices' | 'transactions'>('invoices')
const LIMIT = 20
const invPage = ref(1)
const txPage = ref(1)
watch(id, () => {
  invPage.value = 1
  txPage.value = 1
  tab.value = 'invoices'
})

const projectQuery = useProjectQuery(id)
const invQuery = useProjectInvoicesQuery(id, invPage, LIMIT)
const txQuery = useProjectTransactionsQuery(id, txPage, LIMIT)
const deleteMut = useDeleteProjectMutation()

const p = computed(() => projectQuery.data.value ?? null)
const s = computed(() => p.value?.summary ?? null)
const projectInvoices = computed(() => invQuery.data.value?.data ?? [])
const totalInvoices = computed(() => invQuery.data.value?.pagination.total_rows ?? 0)
const projectTransactions = computed(() => txQuery.data.value?.data ?? [])
const totalTransactions = computed(() => txQuery.data.value?.pagination.total_rows ?? 0)

usePageHeader(() => p.value?.name ?? 'Project', () => (p.value ? [p.value.client_name, p.value.business_name].filter(Boolean).join(' · ') : ''))

const canFinance = computed(() => can('finance.read'))

const STATUS_TAG = {
  active: { label: 'Aktif', severity: 'success' },
  completed: { label: 'Selesai', severity: 'info' },
  archived: { label: 'Arsip', severity: 'secondary' },
} as const

const dialogOpen = ref(false)
const selectedTxId = ref<string | null>(null)
const selectedTx = computed(() => projectTransactions.value.find((t) => t.id === selectedTxId.value) ?? null)

function onSaved(_saved: Project) {}

async function onDelete() {
  if (!p.value) return
  const ok = await ask({
    header: `Hapus project ${p.value.name}?`,
    message: 'Hanya bisa bila project belum punya invoice. Transaksi yang terhubung akan dilepas dari project ini.',
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(p.value.id)
  await router.push('/dashboard/projects')
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" to="/dashboard/projects" label="Semua project" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <div v-if="p && can('invoice.write')" class="flex flex-wrap gap-2">
        <Button label="Hapus" severity="danger" text :loading="deleteMut.isPending.value" @click="onDelete">
          <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Ubah" severity="secondary" outlined @click="dialogOpen = true">
          <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Buat invoice" @click="router.push({ path: '/dashboard/invoices/new', query: { project_id: p.id } })">
          <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <template v-if="p">
      <div class="flex flex-wrap items-center gap-2">
        <Tag :severity="STATUS_TAG[p.status].severity" :value="STATUS_TAG[p.status].label" />
        <p v-if="p.notes" class="text-label text-secondary">{{ p.notes }}</p>
      </div>

      <ProjectFinanceCards :summary="s" :contract-value="p.contract_value" />

      <Tabs v-model:value="tab">
        <TabList>
          <Tab value="invoices">Invoice</Tab>
          <Tab v-if="canFinance" value="transactions">Transaksi</Tab>
        </TabList>
        <TabPanels :pt="{ root: { class: 'px-0' } }">
          <TabPanel value="invoices">
            <div class="min-w-0 overflow-x-auto">
              <InvoiceTable
                :rows="projectInvoices"
                :loading="invQuery.isPending.value"
                :total-records="totalInvoices"
                :page="invPage"
                :limit="LIMIT"
                :show-project="false"
                @page="invPage = $event"
                @select="router.push(`/dashboard/invoices/${$event.id}`)"
              />
            </div>
          </TabPanel>
          <TabPanel v-if="canFinance" value="transactions">
            <div class="min-w-0 overflow-x-auto">
              <TransactionTable
                :rows="projectTransactions"
                :loading="txQuery.isPending.value"
                :total-records="totalTransactions"
                :page="txPage"
                :limit="LIMIT"
                @page="txPage = $event"
                @select="selectedTxId = $event.id"
              />
            </div>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </template>

    <ProjectFormDialog v-model:visible="dialogOpen" :project="p" @saved="onSaved" />
    <TransactionDrawer :transaction-id="selectedTxId" :transaction="selectedTx" @close="selectedTxId = null" />
  </div>
</template>
