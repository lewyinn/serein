<script setup lang="ts">
import { endOfMonth, endOfQuarter, endOfYear, startOfMonth, startOfQuarter, startOfYear } from 'date-fns'
import { PhCalendarDots } from '@phosphor-icons/vue'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'
import { ref, watch } from 'vue'

import { toApiDate } from '@/lib/dates'
import type { ReportPeriod } from '@/types/report'

/** Pilihan periode laporan: bulan/kuartal/tahun berjalan atau rentang kustom. */
const model = defineModel<ReportPeriod>({ required: true })

type Preset = 'month' | 'quarter' | 'year' | 'custom'
const options: Array<{ label: string; value: Preset }> = [
  { label: 'Bulan ini', value: 'month' },
  { label: 'Kuartal ini', value: 'quarter' },
  { label: 'Tahun ini', value: 'year' },
  { label: 'Rentang kustom', value: 'custom' },
]

const preset = ref<Preset>('month')
const range = ref<Date[] | null>(null)

function presetRange(p: Exclude<Preset, 'custom'>, now = new Date()): ReportPeriod {
  if (p === 'quarter') return { from: toApiDate(startOfQuarter(now)), to: toApiDate(endOfQuarter(now)) }
  if (p === 'year') return { from: toApiDate(startOfYear(now)), to: toApiDate(endOfYear(now)) }
  return { from: toApiDate(startOfMonth(now)), to: toApiDate(endOfMonth(now)) }
}

watch(
  [preset, range],
  ([p, r]) => {
    if (p !== 'custom') {
      model.value = presetRange(p)
      return
    }
    const [start, end] = r ?? []
    if (start) model.value = { from: toApiDate(start), to: toApiDate(end ?? start) }
  },
  { immediate: true },
)
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <Select v-model="preset" :options="options" option-label="label" option-value="value" class="w-44" aria-label="Periode laporan">
      <template #dropdownicon><PhCalendarDots class="size-4" aria-hidden="true" /></template>
    </Select>
    <DatePicker
      v-if="preset === 'custom'"
      v-model="range"
      selection-mode="range"
      :manual-input="false"
      date-format="d M yy"
      placeholder="Pilih rentang"
      class="w-full sm:w-56"
      aria-label="Rentang tanggal laporan"
    />
  </div>
</template>
