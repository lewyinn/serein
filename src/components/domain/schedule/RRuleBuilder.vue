<script setup lang="ts">
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import ToggleButton from 'primevue/togglebutton'

import { type RRuleState, type Weekday, WEEKDAY_LABELS, WEEKDAYS, WORKDAYS } from '@/lib/rrule'

const state = defineModel<RRuleState>({ required: true })

const freqOptions = [
  { label: 'Harian', value: 'daily' },
  { label: 'Mingguan', value: 'weekly' },
  { label: 'Bulanan', value: 'monthly' },
  { label: 'Tahunan', value: 'yearly' },
]
const UNIT: Record<RRuleState['freq'], string> = { daily: 'hari', weekly: 'minggu', monthly: 'bulan', yearly: 'tahun' }
const monthlyModeOptions = [
  { label: 'Tanggal', value: 'day' },
  { label: 'Hari ke-', value: 'weekday' },
]
const dayOptions = [
  ...Array.from({ length: 31 }, (_, i) => ({ label: `Tanggal ${i + 1}`, value: i + 1 })),
  { label: 'Hari terakhir bulan', value: -1 },
]
const ordinalOptions = [
  { label: 'Pertama', value: 1 },
  { label: 'Kedua', value: 2 },
  { label: 'Ketiga', value: 3 },
  { label: 'Keempat', value: 4 },
  { label: 'Terakhir', value: -1 },
]
const weekdayOptions = WEEKDAYS.map((d) => ({ label: WEEKDAY_LABELS[d].long, value: d }))
const monthOptions = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'].map(
  (label, i) => ({ label, value: i + 1 }),
)

function toggleDay(day: Weekday, on: boolean) {
  const set = new Set(state.value.weekdays)
  if (on) set.add(day)
  else set.delete(day)
  state.value = { ...state.value, weekdays: WEEKDAYS.filter((d) => set.has(d)) }
}
function setWorkdays() {
  state.value = { ...state.value, weekdays: [...WORKDAYS] }
}
function patch<K extends keyof RRuleState>(key: K, value: RRuleState[K]) {
  state.value = { ...state.value, [key]: value }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <SelectButton
      :model-value="state.freq"
      :options="freqOptions"
      option-label="label"
      option-value="value"
      :allow-empty="false"
      aria-label="Frekuensi"
      class="w-full"
      :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
      @update:model-value="patch('freq', $event)"
    />

    <div class="flex flex-wrap items-center gap-2">
      <label for="rr-interval" class="text-label text-secondary">Setiap</label>
      <InputNumber
        :model-value="state.interval"
        input-id="rr-interval"
        :min="1"
        :max="99"
        show-buttons
        button-layout="horizontal"
        :input-class="'w-12 text-center num'"
        @update:model-value="patch('interval', Number($event) || 1)"
      />
      <span class="text-label text-secondary">{{ UNIT[state.freq] }}</span>
    </div>

    <div v-if="state.freq === 'weekly'" class="flex flex-col gap-2">
      <span id="rr-days" class="text-label text-secondary">Pada hari</span>
      <div class="flex flex-wrap gap-1" role="group" aria-labelledby="rr-days">
        <ToggleButton
          v-for="d in WEEKDAYS"
          :key="d"
          :model-value="state.weekdays.includes(d)"
          :on-label="WEEKDAY_LABELS[d].short"
          :off-label="WEEKDAY_LABELS[d].short"
          :aria-label="WEEKDAY_LABELS[d].long"
          v-tooltip.top="WEEKDAY_LABELS[d].long"
          class="size-10"
          @update:model-value="toggleDay(d, $event)"
        />
        <ToggleButton
          :model-value="state.weekdays.length === 5 && WORKDAYS.every((d) => state.weekdays.includes(d))"
          on-label="Hari kerja"
          off-label="Hari kerja"
          @update:model-value="setWorkdays"
        />
      </div>
    </div>

    <template v-if="state.freq === 'monthly'">
      <SelectButton
        :model-value="state.monthlyMode"
        :options="monthlyModeOptions"
        option-label="label"
        option-value="value"
        :allow-empty="false"
        aria-label="Bulanan berdasarkan"
        @update:model-value="patch('monthlyMode', $event)"
      />
      <div v-if="state.monthlyMode === 'day'" class="flex flex-col gap-1">
        <label for="rr-monthday" class="text-label text-secondary">Tanggal</label>
        <Select :model-value="state.monthDay" input-id="rr-monthday" :options="dayOptions" option-label="label" option-value="value" fluid @update:model-value="patch('monthDay', $event)" />
      </div>
      <div v-else class="grid grid-cols-2 gap-3">
        <div class="flex min-w-0 flex-col gap-1">
          <label for="rr-ordinal" class="text-label text-secondary">Minggu</label>
          <Select :model-value="state.weekOrdinal" input-id="rr-ordinal" :options="ordinalOptions" option-label="label" option-value="value" fluid @update:model-value="patch('weekOrdinal', $event)" />
        </div>
        <div class="flex min-w-0 flex-col gap-1">
          <label for="rr-weekday" class="text-label text-secondary">Hari</label>
          <Select :model-value="state.weekday" input-id="rr-weekday" :options="weekdayOptions" option-label="label" option-value="value" fluid @update:model-value="patch('weekday', $event)" />
        </div>
      </div>
    </template>

    <div v-if="state.freq === 'yearly'" class="grid grid-cols-2 gap-3">
      <div class="flex min-w-0 flex-col gap-1">
        <label for="rr-month" class="text-label text-secondary">Bulan</label>
        <Select :model-value="state.month" input-id="rr-month" :options="monthOptions" option-label="label" option-value="value" fluid @update:model-value="patch('month', $event)" />
      </div>
      <div class="flex min-w-0 flex-col gap-1">
        <label for="rr-yday" class="text-label text-secondary">Tanggal</label>
        <Select :model-value="state.monthDay" input-id="rr-yday" :options="dayOptions" option-label="label" option-value="value" fluid @update:model-value="patch('monthDay', $event)" />
      </div>
    </div>
  </div>
</template>
