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
      borderWidth: 3,
      hoverOffset: 4,
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: cssVar('--ink'),
      borderWidth: 0,
      titleColor: cssVar('--on-ink'),
      bodyColor: cssVar('--accent-2'),
      padding: 10,
      cornerRadius: 10,
      callbacks: {
        label: (item: { dataIndex: number }) => {
          const s = slices.value[item.dataIndex]
          return s ? `${formatRupiah(s.amount)} (${formatPercent(s.pct)})` : ''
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
  <div class="flex flex-col gap-5 sm:flex-row sm:items-center">
    <div class="relative mx-auto size-44 shrink-0 sm:mx-0" role="img" :aria-label="summary">
      <Chart type="doughnut" :data="chartData" :options="chartOptions" class="size-full" />
      <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span class="text-caption text-tertiary">Total</span>
        <span class="num font-mono text-h2 font-bold text-ink">{{ formatCompact(total) }}</span>
      </div>
    </div>

    <ul class="flex min-w-0 flex-1 flex-col gap-2">
      <li v-for="s in slices" :key="s.key">
        <component
          :is="s.id ? 'a' : 'div'"
          :href="s.id ? '#' : undefined"
          class="flex items-center gap-2.5 rounded-control px-2 py-1.5 transition-colors"
          :class="s.id ? 'hover:bg-surface-muted' : ''"
          @click.prevent="s.id && emit('select', s.id)"
        >
          <span class="size-2.5 shrink-0 rounded-full" :style="{ backgroundColor: s.color }" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate text-label font-medium text-ink">{{ s.name }}</span>
          <span class="rounded-md bg-surface-muted px-1.5 py-0.5 text-caption font-semibold text-secondary">
            {{ formatPercent(s.pct) }}
          </span>
          <span class="num shrink-0 font-mono text-caption font-bold text-ink">{{ formatCompact(s.amount) }}</span>
        </component>
      </li>
    </ul>
  </div>
</template>
