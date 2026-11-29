<script setup lang="ts">
import Chart from 'primevue/chart'
import Message from 'primevue/message'
import { computed } from 'vue'

import { baseChartOptions, cssVar, withAlpha } from '@/lib/chart'
import { formatDate } from '@/lib/dates'
import { formatCompact, formatRupiah, formatSigned } from '@/lib/money'
import type { CashflowProjection } from '@/types/dashboard'

const props = defineProps<{ projection: CashflowProjection }>()

const isBalance = computed(() => props.projection.scope === 'overview')
const threshold = computed(() => props.projection.safe_threshold)
const days = computed(() => props.projection.days)
const firstBreach = computed(() => (isBalance.value ? props.projection.breaches[0] ?? null : null))

const chartData = computed(() => {
  const ink = cssVar('--ink')
  const expense = cssVar('--expense')
  const below = (v: number) => isBalance.value && v < threshold.value
  const datasets: Record<string, unknown>[] = [
    {
      label: isBalance.value ? 'Saldo proyeksi' : 'Arus kas bersih',
      data: days.value.map((d) => d.balance),
      borderColor: ink,
      backgroundColor: withAlpha(cssVar('--accent'), 0.12),
      fill: true,
      tension: 0.3,
      borderWidth: 2,
      pointRadius: days.value.map((d) => (below(d.balance) ? 4 : 0)),
      pointHoverRadius: 5,
      pointBackgroundColor: days.value.map((d) => (below(d.balance) ? expense : ink)),
      pointBorderColor: cssVar('--surface-muted'),
      pointBorderWidth: 2,
    },
  ]
  if (isBalance.value) {
    datasets.push({
      label: 'Batas aman',
      data: days.value.map(() => threshold.value),
      borderColor: expense,
      borderDash: [6, 6],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
    })
  }
  return { labels: days.value.map((d) => formatDate(d.date, 'd MMM')), datasets }
})

const chartOptions = computed(() =>
  baseChartOptions({
    plugins: {
      legend: { display: isBalance.value, position: 'bottom', align: 'start' },
      tooltip: {
        filter: (item: { datasetIndex: number }) => item.datasetIndex === 0,
        callbacks: {
          title: (items: Array<{ dataIndex: number }>) => {
            const day = days.value[items[0]?.dataIndex ?? 0]
            return day ? formatDate(day.date) : ''
          },
          label: (item: { dataIndex: number }) => {
            const day = days.value[item.dataIndex]
            if (!day) return ''
            return `${isBalance.value ? 'Saldo' : 'Bersih'} ${formatRupiah(day.balance)}`
          },
          afterBody: (items: Array<{ dataIndex: number }>) => {
            const day = days.value[items[0]?.dataIndex ?? 0]
            if (!day?.items.length) return []
            const lines = day.items
              .slice(0, 4)
              .map((i) => `${formatSigned(Math.abs(i.amount), i.amount >= 0 ? 'income' : 'expense')} · ${i.label}`)
            if (day.items.length > 4) lines.push(`+${day.items.length - 4} item lain`)
            return lines
          },
        },
      },
    },
    scales: {
      x: { ticks: { maxTicksLimit: 7, maxRotation: 0 } },
      y: { ticks: { maxTicksLimit: 5, callback: (v: number) => formatCompact(v) } },
    },
  }),
)

const summary = computed(() => {
  const last = days.value[days.value.length - 1]
  if (!last) return 'Belum ada data proyeksi.'
  return `${isBalance.value ? 'Saldo' : 'Arus kas bersih'} diproyeksikan ${formatRupiah(last.balance)} pada ${formatDate(last.date)}.`
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <Message v-if="firstBreach" severity="warn" size="small">
      Saldo diproyeksikan di bawah {{ formatCompact(threshold) }} pada {{ formatDate(firstBreach.date, 'd MMM') }}.
    </Message>
    <div class="h-64 md:h-72" role="img" :aria-label="summary">
      <Chart type="line" :data="chartData" :options="chartOptions" class="h-full" />
    </div>
    <ul class="sr-only" :aria-label="`Rincian harian: ${summary}`">
      <li v-for="d in days" :key="d.date">
        {{ formatDate(d.date) }}: masuk {{ formatRupiah(d.inflow) }}, keluar {{ formatRupiah(d.outflow) }},
        {{ isBalance ? 'saldo' : 'bersih' }} {{ formatRupiah(d.balance) }}
      </li>
    </ul>
  </div>
</template>
