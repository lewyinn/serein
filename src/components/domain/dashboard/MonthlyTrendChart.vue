<script setup lang="ts">
import Chart from 'primevue/chart'
import { computed } from 'vue'

import { baseChartOptions, cssVar } from '@/lib/chart'
import { formatMonthShort } from '@/lib/dates'
import { formatCompact, formatRupiah } from '@/lib/money'
import type { MonthlyTrendPoint } from '@/types/dashboard'

const props = defineProps<{ points: MonthlyTrendPoint[] }>()
const emit = defineEmits<{ select: [month: string, kind: 'income' | 'expense'] }>()

const chartData = computed(() => {
  const surface = cssVar('--surface-muted')
  const bar = (label: string, color: string, data: number[]) => ({
    label,
    data,
    backgroundColor: color,
    borderColor: surface,
    borderWidth: 2,
    borderSkipped: 'start',
    borderRadius: { topLeft: 4, topRight: 4 },
    maxBarThickness: 16,
    categoryPercentage: 0.7,
    barPercentage: 0.9,
  })
  return {
    labels: props.points.map((p) => formatMonthShort(p.month)),
    datasets: [
      bar('Pemasukan', cssVar('--income'), props.points.map((p) => p.income)),
      bar('Pengeluaran', cssVar('--expense'), props.points.map((p) => p.expense)),
    ],
  }
})

const chartOptions = computed(() =>
  baseChartOptions({
    plugins: {
      legend: { display: true, position: 'bottom', align: 'start' },
      tooltip: {
        callbacks: {
          label: (item: { dataset: { label: string }; raw: number }) => `${item.dataset.label} ${formatRupiah(item.raw)}`,
        },
      },
    },
    scales: {
      x: { grid: { display: false } },
      y: { ticks: { maxTicksLimit: 5, callback: (v: number) => formatCompact(v) } },
    },
    onClick: (_e: unknown, elements: Array<{ index: number; datasetIndex: number }>) => {
      const el = elements[0]
      const point = el ? props.points[el.index] : undefined
      if (el && point) emit('select', point.month, el.datasetIndex === 0 ? 'income' : 'expense')
    },
  }),
)

const summary = computed(
  () =>
    'Tren 12 bulan: ' +
    props.points.map((p) => `${formatMonthShort(p.month)} masuk ${formatRupiah(p.income)}, keluar ${formatRupiah(p.expense)}`).join('; '),
)
</script>

<template>
  <div class="h-64" role="img" :aria-label="summary">
    <Chart type="bar" :data="chartData" :options="chartOptions" class="h-full" />
  </div>
</template>
