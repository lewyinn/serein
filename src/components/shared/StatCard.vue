<script setup lang="ts">
import Card from 'primevue/card'
import Chart from 'primevue/chart'
import ProgressBar from 'primevue/progressbar'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { type Component, computed } from 'vue'

import { cssVar, sparklineOptions, withAlpha } from '@/lib/chart'
import { formatCompact, formatNumber, formatRupiah, MINUS } from '@/lib/money'
import { deltaTag } from '@/lib/tags'

const props = withDefaults(
  defineProps<{
    label: string
    icon?: Component
    /** Warna ubin ikon: netral, pemasukan, atau pengeluaran. */
    tone?: 'neutral' | 'income' | 'expense'
    value?: number | null
    format?: 'money' | 'compact' | 'number'
    unit?: string
    deltaPct?: number | null
    deltaInverse?: boolean
    hint?: string
    trend?: number[]
    trendColor?: string
    progress?: { value: number; max: number } | null
    loading?: boolean
  }>(),
  {
    icon: undefined,
    tone: 'neutral',
    value: null,
    format: 'compact',
    unit: undefined,
    deltaPct: undefined,
    deltaInverse: false,
    hint: undefined,
    trend: undefined,
    trendColor: '--ink',
    progress: null,
    loading: false,
  },
)

const display = computed(() => {
  const v = props.value
  if (v === null || v === undefined) return { sign: '', currency: '', amount: '—' }
  if (props.format === 'number') return { sign: '', currency: '', amount: formatNumber(v) }
  const text = props.format === 'money' ? formatRupiah(v) : formatCompact(v)
  const sign = text.startsWith(MINUS) ? MINUS : ''
  return { sign, currency: 'Rp', amount: text.replace(MINUS, '').replace(/^Rp\s/, '') }
})

const fullValue = computed(() =>
  props.value !== null && props.value !== undefined && props.format !== 'number' ? formatRupiah(props.value) : undefined,
)

const delta = computed(() =>
  props.deltaPct === undefined ? null : deltaTag(props.deltaPct, { inverse: props.deltaInverse }),
)

const progressPct = computed(() => {
  if (!props.progress || props.progress.max <= 0) return 0
  return Math.min(100, Math.round((props.progress.value * 100) / props.progress.max))
})

const chartData = computed(() => {
  if (!props.trend?.length) return null
  const color = cssVar(props.trendColor)
  return {
    labels: props.trend.map((_, i) => i),
    datasets: [{ data: props.trend, borderColor: color, backgroundColor: withAlpha(color, 0.12), fill: true }],
  }
})
const chartOptions = sparklineOptions()

const tileClass = computed(() => {
  if (props.tone === 'income') return 'bg-income-soft text-income'
  if (props.tone === 'expense') return 'bg-expense-soft text-expense'
  return 'bg-surface-muted text-ink'
})
</script>

<template>
  <Card class="h-full">
    <template #content>
      <div class="flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2.5 text-label text-secondary">
            <span v-if="icon" :class="['flex size-9 shrink-0 items-center justify-center rounded-control', tileClass]" aria-hidden="true">
              <component :is="icon" class="size-5" />
            </span>
            <span class="truncate font-semibold">{{ label }}</span>
          </div>
          <Tag v-if="delta && !loading" :severity="delta.severity" :value="delta.label" class="shrink-0 whitespace-nowrap">
            <template #icon>
              <component :is="delta.icon" v-if="delta.icon" class="size-3 shrink-0" aria-hidden="true" />
            </template>
          </Tag>
        </div>

        <div class="flex items-end justify-between gap-2">
          <Skeleton v-if="loading" height="2rem" width="8rem" />
          <p v-else v-tooltip.bottom="fullValue" class="num flex min-w-0 items-baseline gap-1 whitespace-nowrap text-h1 font-bold 2xl:text-stat">
            <span v-if="display.sign">{{ display.sign }}</span>
            <span v-if="display.currency" class="text-caption text-secondary">{{ display.currency }}</span>
            <span>{{ display.amount }}</span>
            <span v-if="unit" class="text-caption text-secondary">{{ unit }}</span>
          </p>
          <div v-if="chartData && !loading" class="h-9 w-16 shrink-0" aria-hidden="true">
            <Chart type="line" :data="chartData" :options="chartOptions" class="h-full w-full" />
          </div>
        </div>

        <div v-if="progress && !loading" class="flex flex-col gap-1">
          <ProgressBar :value="progressPct" :show-value="false" :aria-label="`${label}: ${progressPct}%`" />
          <span class="num text-caption text-tertiary">
            {{ formatCompact(progress.value) }} / {{ formatCompact(progress.max) }} · {{ progressPct }}%
          </span>
        </div>

        <p v-if="hint" class="text-caption text-tertiary">{{ hint }}</p>
      </div>
    </template>
  </Card>
</template>
