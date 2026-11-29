<script setup lang="ts">
import { PhCalendarCheck } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Chart from 'primevue/chart'
import Tag from 'primevue/tag'
import Timeline from 'primevue/timeline'
import { computed } from 'vue'

import { baseChartOptions, cssVar, withAlpha } from '@/lib/chart'
import { formatCompact, formatRupiah } from '@/lib/money'

const next = [
  { date: '25 Nov 2026', note: 'Tercatat otomatis' },
  { date: '25 Des 2026', note: 'Berikutnya' },
  { date: '25 Jan 2027', note: '' },
]

const days = Array.from({ length: 15 }, (_, i) => i * 2 + 1)
const balance = [8.4, 7.9, 7.1, 6.2, 5.6, 4.9, 4.1, 3.4, 2.6, 1.9, 1.2, 15.2, 14.6, 13.9, 13.1]
const chartData = computed(() => {
  const expense = cssVar('--expense')
  return {
    labels: days.map((d) => `${d}`),
    datasets: [
      {
        label: 'Saldo',
        data: balance.map((v) => Math.round(v * 1_000_000)),
        borderColor: cssVar('--ink'),
        backgroundColor: withAlpha(cssVar('--accent'), 0.12),
        fill: true,
        tension: 0.3,
        borderWidth: 2,
        pointRadius: balance.map((v) => (v < 2 ? 3 : 0)),
        pointBackgroundColor: expense,
      },
      {
        label: 'Batas aman',
        data: days.map(() => 2_000_000),
        borderColor: expense,
        borderDash: [6, 6],
        borderWidth: 1.5,
        pointRadius: 0,
      },
    ],
  }
})
const chartOptions = baseChartOptions({
  animation: false,
  plugins: { tooltip: { enabled: false } },
  scales: { x: { ticks: { maxTicksLimit: 6 } }, y: { ticks: { maxTicksLimit: 4, callback: (v: number) => formatCompact(v) } } },
})
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-5">
    <Card class="sm:col-span-2">
      <template #content>
        <div class="flex flex-col gap-3">
          <div class="flex items-center gap-2 text-label text-secondary">
            <PhCalendarCheck class="size-4" aria-hidden="true" />
            Gaji bulanan
          </div>
          <p class="num text-h1 text-income">+{{ formatRupiah(12500000) }}</p>
          <div class="flex flex-wrap items-center gap-2">
            <Tag severity="secondary" value="Setiap bulan tgl 25" />
            <Tag severity="success" value="Otomatis" />
          </div>
          <span class="font-mono text-caption text-tertiary">FREQ=MONTHLY;BYMONTHDAY=25</span>
          <Timeline :value="next" class="mt-1" :pt="{ eventOpposite: { class: 'hidden' } }">
            <template #marker="{ index }">
              <span :class="['block size-2.5 rounded-full', index === 0 ? 'bg-income' : 'bg-border-strong']" />
            </template>
            <template #content="{ item }">
              <div class="flex flex-col pb-2">
                <span class="num text-label">{{ item.date }}</span>
                <span v-if="item.note" class="text-caption text-tertiary">{{ item.note }}</span>
              </div>
            </template>
          </Timeline>
        </div>
      </template>
    </Card>
    <div class="min-w-0 rounded-card border border-border bg-surface-muted p-5 sm:col-span-3">
      <p class="text-h2">Proyeksi 30 hari</p>
      <p class="mb-3 text-caption text-tertiary">Gaji tgl 25 menyelamatkan saldo dari batas aman</p>
      <div class="h-52">
        <Chart type="line" :data="chartData" :options="chartOptions" class="h-full" />
      </div>
    </div>
  </div>
</template>
