<script setup lang="ts">
import { PhArrowsClockwise, PhBuildings, PhDownloadSimple } from '@phosphor-icons/vue'
import { endOfMonth, startOfMonth } from 'date-fns'
import Button from 'primevue/button'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import PnLReportPanel from '@/components/domain/report/PnLReportPanel.vue'
import ReportPeriodPicker from '@/components/domain/report/ReportPeriodPicker.vue'
import TaxReportPanel from '@/components/domain/report/TaxReportPanel.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { downloadCsv, pnlCsv, taxCsv } from '@/composables/report/reportCsv'
import { usePnLReportQuery, useTaxReportQuery } from '@/composables/report/useReportQueries'
import { formatDate, toApiDate } from '@/lib/dates'
import type { ReportPeriod } from '@/types/report'

const router = useRouter()
const ws = useWorkspace()
const hasAnyBusiness = computed(() => ws.businesses.value.length > 0 || !ws.query.isSuccess.value)
const workspaceName = computed(() => (ws.kind.value === 'business' ? (ws.activeBusiness.value?.name ?? 'Bisnis') : 'Semua bisnis'))

const now = new Date()
const period = ref<ReportPeriod>({ from: toApiDate(startOfMonth(now)), to: toApiDate(endOfMonth(now)) })
const tab = ref<'pnl' | 'taxes'>('pnl')

const pnlQuery = usePnLReportQuery(period)
const taxQuery = useTaxReportQuery(period, () => tab.value === 'taxes')

const pnl = computed(() => pnlQuery.data.value ?? null)
const taxes = computed(() => taxQuery.data.value ?? null)

usePageHeader('Laporan & Pajak', () => `${workspaceName.value} · ${formatDate(period.value.from)} – ${formatDate(period.value.to)}`)

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bisnis'
}

const canExport = computed(() => (tab.value === 'pnl' ? !!pnl.value : !!taxes.value))
function exportCsv() {
  const name = slug(workspaceName.value)
  if (tab.value === 'pnl' && pnl.value) {
    downloadCsv(`laba-rugi-${name}-${pnl.value.from}-${pnl.value.to}.csv`, pnlCsv(pnl.value))
  } else if (tab.value === 'taxes' && taxes.value) {
    downloadCsv(`rekap-pajak-${name}-${taxes.value.from}-${taxes.value.to}.csv`, taxCsv(taxes.value))
  }
}

function refresh() {
  void (tab.value === 'pnl' ? pnlQuery.refetch() : taxQuery.refetch())
}
</script>

<template>
  <EmptyState
    v-if="!hasAnyBusiness"
    :icon="PhBuildings"
    title="Buat bisnis pertama Anda dulu"
    description="Laporan laba rugi dan rekap pajak dihitung dari transaksi dan invoice bisnis."
  >
    <Button label="Kelola bisnis" @click="router.push('/dashboard/businesses')" />
  </EmptyState>
  <div v-else class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-secondary">
        {{ ws.kind.value === 'business' ? `Laporan untuk ${workspaceName}.` : 'Gabungan semua bisnis. Pilih bisnis di sidebar untuk melihat satu per satu.' }}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <ReportPeriodPicker v-model="period" />
        <Button severity="secondary" outlined aria-label="Muat ulang laporan" @click="refresh">
          <template #icon><PhArrowsClockwise class="size-4" aria-hidden="true" /></template>
        </Button>
        <Button label="Ekspor CSV" severity="secondary" outlined :disabled="!canExport" @click="exportCsv">
          <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <Tabs v-model:value="tab">
      <TabList>
        <Tab value="pnl">Laba rugi</Tab>
        <Tab value="taxes">Rekap pajak</Tab>
      </TabList>
      <TabPanels :pt="{ root: { class: 'px-0' } }">
        <TabPanel value="pnl">
          <QueryErrorState v-if="pnlQuery.isError.value" :error="pnlQuery.error.value" @retry="pnlQuery.refetch()" />
          <PnLReportPanel v-else :report="pnl" :loading="pnlQuery.isPending.value" />
        </TabPanel>
        <TabPanel value="taxes">
          <QueryErrorState v-if="taxQuery.isError.value" :error="taxQuery.error.value" @retry="taxQuery.refetch()" />
          <TaxReportPanel v-else :report="taxes" :loading="taxQuery.isPending.value" />
        </TabPanel>
      </TabPanels>
    </Tabs>
  </div>
</template>
