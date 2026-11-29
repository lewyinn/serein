<script setup lang="ts">
import Chart from 'primevue/chart'
import { computed } from 'vue'

import { baseChartOptions, cssVar } from '@/lib/chart'
import { formatCompact, formatRupiah } from '@/lib/money'

const props = defineProps<{ items: Array<{ key: string; label: string; amount: number }>; title: string }>()
const emit = defineEmits<{ select: [key: string] }>()

const rows = computed(() => [...props.items].sort((a, b) => b.amount - a.amount).slice(0, 8))

const chartData = computed(() => ({
  labels: rows.value.map((r) => r.label),
  datasets: [
    {
      label: props.title,
      data: rows.value.map((r) => r.amount),
      backgroundColor: cssVar('--chart-1'),
      borderColor: cssVar('--surface'),
      borderWidth: 2,
      borderSkipped: 'start',
      borderRadius: { topRight: 4, bottomRight: 4 },
      maxBarThickness: 14,
    },
  ],
}))

const chartOptions = computed(() =>
  baseChartOptions({
    indexAxis: 'y',
    interaction: { mode: 'nearest', intersect: true, axis: 'y' },
    plugins: { tooltip: { callbacks: { label: (item: { raw: number }) => formatRupiah(item.raw) } } },
    scales: {
      x: { ticks: { maxTicksLimit: 4, callback: (v: number) => formatCompact(v) } },
      y: { grid: { display: false } },
    },
    onClick: (_e: unknown, elements: Array<{ index: number }>) => {
      const row = rows.value[elements[0]?.index ?? -1]
      if (row) emit('select', row.key)
    },
  }),
)

const height = computed(() => `${Math.max(3, rows.value.length) * 2.25 + 2}rem`)
const summary = computed(() => `${props.title}: ` + rows.value.map((r) => `${r.label} ${formatRupiah(r.amount)}`).join(', '))
</script>

<template>
  <div :style="{ height }" role="img" :aria-label="summary">
    <Chart type="bar" :data="chartData" :options="chartOptions" class="h-full" />
  </div>
</template>
