<script setup lang="ts">
import Chart from 'primevue/chart'
import { computed } from 'vue'

import { CATEGORICAL_SLOTS, chartOtherColor, chartPalette, cssVar } from '@/lib/chart'
import { formatCompact, formatPercent, formatRupiah } from '@/lib/money'
import type { CategoryExpenseItem } from '@/types/dashboard'

const props = defineProps<{ items: CategoryExpenseItem[]; total: number }>()
const emit = defineEmits<{ select: [categoryId: string] }>()

const HEX = /^#[0-9a-f]{6}$/i

const slices = computed(() => {
  const palette = chartPalette()
  const sorted = [...props.items].sort((a, b) => b.amount - a.amount)
  const top = sorted.slice(0, CATEGORICAL_SLOTS).map((item, i) => ({
    key: item.category_id ?? `cat-${i}`,
    id: item.category_id,
    name: item.name,
    amount: item.amount,
    pct: item.pct,
    color: HEX.test(item.color ?? '') ? item.color : (palette[i] ?? chartOtherColor()),
  }))
  const rest = sorted.slice(CATEGORICAL_SLOTS)
  if (rest.length) {
    top.push({
      key: 'lainnya',
      id: null,
      name: 'Lainnya',
      amount: rest.reduce((s, r) => s + r.amount, 0),
      pct: rest.reduce((s, r) => s + (r.pct ?? 0), 0),
      color: chartOtherColor(),
    })
  }
  return top
})

const chartData = computed(() => ({
  labels: slices.value.map((s) => s.name),
  datasets: [
    {
      data: slices.value.map((s) => s.amount),
      backgroundColor: slices.value.map((s) => s.color),
      borderColor: cssVar('--surface'),
      borderWidth: 2,
      hoverOffset: 4,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '72%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: cssVar('--surface-sunken'),
      borderColor: cssVar('--border-strong'),
      borderWidth: 1,
      titleColor: cssVar('--ink'),
      bodyColor: cssVar('--text-secondary'),
      padding: 10,
      cornerRadius: 10,
      callbacks: {
        label: (item: { dataIndex: number }) => {
          const s = slices.value[item.dataIndex]
          return s ? `${formatRupiah(s.amount)} · ${formatPercent(s.pct)}` : ''
        },
      },
    },
  },
  onClick: (_e: unknown, elements: Array<{ index: number }>) => {
    const id = slices.value[elements[0]?.index ?? -1]?.id
    if (id) emit('select', id)
  },
}))

const summary = computed(
  () => `Pengeluaran ${formatRupiah(props.total)}: ` + slices.value.map((s) => `${s.name} ${formatPercent(s.pct)}`).join(', '),
)
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="relative mx-auto size-48" role="img" :aria-label="summary">
      <Chart type="doughnut" :data="chartData" :options="chartOptions" class="size-full" />
      <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span class="text-caption text-tertiary">Total</span>
        <span class="num text-h2">{{ formatCompact(total) }}</span>
      </div>
    </div>
    <ul class="flex flex-wrap gap-2">
      <li v-for="s in slices" :key="s.key">
        <component
          :is="s.id ? 'a' : 'span'"
          :href="s.id ? '#' : undefined"
          class="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-caption"
          :class="s.id ? 'hover:bg-surface-muted' : ''"
          @click.prevent="s.id && emit('select', s.id)"
        >
          <span class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: s.color }" aria-hidden="true" />
          <span class="text-secondary">{{ s.name }}</span>
          <span class="num font-semibold text-ink">{{ formatPercent(s.pct) }}</span>
        </component>
      </li>
    </ul>
  </div>
</template>
