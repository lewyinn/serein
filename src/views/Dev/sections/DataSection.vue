<script setup lang="ts">
import { PhArrowDownLeft, PhArrowUpRight, PhListChecks, PhScales, PhSquaresFour, PhWallet } from '@phosphor-icons/vue'
import Chart from 'primevue/chart'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Menu from 'primevue/menu'
import Panel from 'primevue/panel'
import Skeleton from 'primevue/skeleton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref } from 'vue'

import StatCard from '@/components/shared/StatCard.vue'
import { baseChartOptions, cssVar } from '@/lib/chart'
import { formatDate, formatDayHeader, formatRelativeDay, formatRelativeTime } from '@/lib/dates'
import { formatCompact, formatPercent, formatRupiah, formatSigned, parseRupiah, type MoneyKind } from '@/lib/money'
import { scopeTag } from '@/lib/tags'

const rows = [
  { id: 1, date: '2026-11-23', category: 'Makan', desc: 'Makan siang', business: '', scope: 'personal', account: 'GoPay', kind: 'expense', amount: 45000 },
  { id: 2, date: '2026-11-23', category: 'Pendapatan Jasa', desc: 'Pembayaran INV/2026/11/0007', business: 'Studio Rapi', scope: 'business', account: 'BCA', kind: 'income', amount: 7500000 },
  { id: 3, date: '2026-11-22', category: 'Hosting', desc: 'VPS bulanan', business: 'Studio Rapi', scope: 'business', account: 'Kartu Kredit', kind: 'expense', amount: 350000 },
  { id: 4, date: '2026-11-22', category: 'Transfer', desc: 'Isi GoPay', business: '', scope: null, account: 'BCA → GoPay', kind: 'transfer', amount: 500000 },
]
const loading = ref(false)

const now = new Date()
const iso = (offset: number) => {
  const d = new Date(now)
  d.setDate(d.getDate() + offset)
  return d.toISOString()
}
const moneyChecks = [
  { input: '0', fn: 'formatRupiah', out: formatRupiah(0), expect: 'Rp 0' },
  { input: '1250000', fn: 'formatRupiah', out: formatRupiah(1250000), expect: 'Rp 1.250.000' },
  { input: '-450000', fn: 'formatRupiah', out: formatRupiah(-450000), expect: '−Rp 450.000' },
  { input: '12450000', fn: 'formatCompact', out: formatCompact(12450000), expect: 'Rp 12,4 jt' },
  { input: '1200000000', fn: 'formatCompact', out: formatCompact(1200000000), expect: 'Rp 1,2 M' },
  { input: '7500000 (income)', fn: 'formatSigned', out: formatSigned(7500000, 'income'), expect: '+Rp 7.500.000' },
  { input: '"Rp 1.250.000"', fn: 'parseRupiah', out: String(parseRupiah('Rp 1.250.000')), expect: '1250000' },
  { input: '2.5', fn: 'formatPercent', out: formatPercent(2.5), expect: '2,5%' },
  { input: '2026-11-23', fn: 'formatDate', out: formatDate('2026-11-23'), expect: '23 Nov 2026' },
  { input: '2026-11-23', fn: 'formatDayHeader', out: formatDayHeader('2026-11-23'), expect: 'Senin, 23 Nov' },
  { input: 'hari ini +3', fn: 'formatRelativeDay', out: formatRelativeDay(iso(3).slice(0, 10)), expect: '3 hari lagi' },
  { input: 'sekarang', fn: 'formatRelativeTime', out: formatRelativeTime(now), expect: 'HH:mm tadi' },
].map((c) => ({ ...c, ok: c.expect.includes('HH:mm') ? c.out.endsWith('tadi') : c.out === c.expect }))

const netByDate = computed(() => {
  const map: Record<string, number> = {}
  for (const r of rows) {
    if (r.kind === 'transfer') continue
    map[r.date] = (map[r.date] ?? 0) + (r.kind === 'income' ? r.amount : -r.amount)
  }
  return map
})
const amountClass = (kind: string) => (kind === 'income' ? 'text-income' : kind === 'expense' ? 'text-expense' : 'text-transfer')

const months = ['Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov']
const chartData = computed(() => ({
  labels: months,
  datasets: [
    { label: 'Pemasukan', data: [18, 22, 19, 24, 21, 25].map((v) => v * 1_000_000), backgroundColor: cssVar('--income'), borderRadius: 6, maxBarThickness: 18 },
    { label: 'Pengeluaran', data: [12, 14, 11, 13, 15, 11].map((v) => v * 1_000_000), backgroundColor: cssVar('--expense'), borderRadius: 6, maxBarThickness: 18 },
  ],
}))
const chartOptions = baseChartOptions({
  plugins: { legend: { display: true, position: 'bottom' } },
  scales: { y: { ticks: { callback: (v: number) => formatCompact(v) } } },
})

const navItems = [
  {
    label: 'Ringkasan',
    items: [
      { label: 'Overview', active: true },
      { label: 'Personal' },
      { label: 'Bisnis' },
    ],
  },
  { label: 'Keuangan', items: [{ label: 'Transaksi', badge: 3 }, { label: 'Jadwal' }] },
]
</script>

<template>
  <Panel header="Data: stat card, tabel, chart, tabs, menu" toggleable>
    <div class="flex flex-col gap-6">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pemasukan" :icon="PhArrowDownLeft" :value="24830000" :delta-pct="12" :trend="[8, 12, 9, 14, 13, 18, 21]" trend-color="--income" />
        <StatCard label="Pengeluaran" :icon="PhArrowUpRight" :value="11200000" :delta-pct="-4" delta-inverse :trend="[10, 9, 11, 8, 9, 7, 8]" trend-color="--expense" />
        <StatCard label="Ditagih / kontrak" :icon="PhScales" :value="12000000" :progress="{ value: 12000000, max: 18000000 }" />
        <StatCard label="Saldo total" :icon="PhWallet" :value="null" loading />
      </div>

      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <h2 class="text-h2">DataTable grouped per tanggal</h2>
          <label class="flex items-center gap-2 text-label text-secondary">
            <ToggleSwitch v-model="loading" input-id="ui-loading" /> Skeleton
          </label>
        </div>
        <DataTable
          :value="rows"
          row-group-mode="subheader"
          group-rows-by="date"
          data-key="id"
          :pt="{ rowGroupHeaderCell: { colspan: 5 } }"
        >
          <template #groupheader="{ data }">
            <div class="flex items-center justify-between">
              <span class="font-semibold">{{ formatDayHeader(data.date) }}</span>
              <span class="num text-label text-secondary">Net {{ formatRupiah(netByDate[data.date] ?? 0) }}</span>
            </div>
          </template>
          <Column field="category" header="Kategori">
            <template #body="{ data }">
              <Skeleton v-if="loading" width="6rem" />
              <span v-else>{{ data.category }}</span>
            </template>
          </Column>
          <Column header="Deskripsi">
            <template #body="{ data }">
              <Skeleton v-if="loading" width="10rem" />
              <div v-else class="flex flex-col">
                <span>{{ data.desc }}</span>
                <span v-if="data.business" class="text-caption text-tertiary">{{ data.business }}</span>
              </div>
            </template>
          </Column>
          <Column header="Scope">
            <template #body="{ data }">
              <Tag v-if="data.scope && !loading" :severity="scopeTag(data.scope).severity" :value="scopeTag(data.scope).label" />
            </template>
          </Column>
          <Column field="account" header="Akun" />
          <Column header="Nominal" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
            <template #body="{ data }">
              <Skeleton v-if="loading" width="6rem" class="ml-auto" />
              <span v-else :class="['num font-semibold', amountClass(data.kind)]">
                {{ formatSigned(data.amount, data.kind as MoneyKind) }}
              </span>
            </template>
          </Column>
        </DataTable>
      </div>

      <div class="grid gap-4 lg:grid-cols-3">
        <div class="min-w-0 rounded-card bg-surface-muted p-5 lg:col-span-2">
          <h2 class="mb-3 text-h2">Tren bulanan (Chart.js)</h2>
          <div class="h-64">
            <Chart type="bar" :data="chartData" :options="chartOptions" class="h-full" />
          </div>
        </div>
        <div class="flex min-w-0 flex-col gap-3">
          <h2 class="text-h2">Menu nav (item aktif)</h2>
          <Menu :model="navItems" class="w-full">
            <template #item="{ item, props }">
              <a
                v-bind="props.action"
                :class="[
                  'flex items-center gap-2 rounded-control border',
                  item.active ? 'border-border bg-surface text-ink shadow-xs' : 'border-transparent',
                ]"
                :aria-current="item.active ? 'page' : undefined"
              >
                <component :is="item.active ? PhSquaresFour : PhListChecks" class="size-4" aria-hidden="true" />
                <span>{{ item.label }}</span>
                <Tag v-if="item.badge" :value="String(item.badge)" severity="warn" class="ml-auto" />
              </a>
            </template>
          </Menu>
        </div>
      </div>

      <Tabs value="list">
        <TabList>
          <Tab value="list">List</Tab>
          <Tab value="board">Board</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="list"><p class="text-secondary">Konten tab List.</p></TabPanel>
          <TabPanel value="board"><p class="text-secondary">Konten tab Board.</p></TabPanel>
        </TabPanels>
      </Tabs>

      <div class="flex flex-col gap-2">
        <h2 class="text-h2">Cek manual lib/money.ts & lib/dates.ts</h2>
        <DataTable :value="moneyChecks" size="small">
          <Column field="fn" header="Fungsi"><template #body="{ data }"><span class="font-mono">{{ data.fn }}</span></template></Column>
          <Column field="input" header="Input" />
          <Column field="out" header="Hasil"><template #body="{ data }"><span class="num">{{ data.out }}</span></template></Column>
          <Column field="expect" header="Diharapkan" />
          <Column header="Status">
            <template #body="{ data }">
              <Tag :severity="data.ok ? 'success' : 'danger'" :value="data.ok ? 'Sesuai' : 'Beda'" />
            </template>
          </Column>
        </DataTable>
      </div>
    </div>
  </Panel>
</template>
