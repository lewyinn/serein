<script setup lang="ts">
import { PhArrowCounterClockwise, PhCalendarCheck } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Message from 'primevue/message'
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  from?: string
  to?: string
}>()

const emit = defineEmits<{
  'update:from': [value: string | undefined]
  'update:to': [value: string | undefined]
}>()

const fromDate = ref<Date | null>(props.from ? new Date(props.from) : null)
const toDate = ref<Date | null>(props.to ? new Date(props.to) : null)
const activePreset = ref<'all' | 'today' | '24h' | '7d' | '30d' | 'custom'>(
  props.from || props.to ? 'custom' : 'all',
)

watch(
  () => [props.from, props.to] as const,
  ([nextFrom, nextTo]) => {
    const curFrom = fromDate.value?.toISOString()
    const curTo = toDate.value?.toISOString()
    if (nextFrom !== curFrom) fromDate.value = nextFrom ? new Date(nextFrom) : null
    if (nextTo !== curTo) toDate.value = nextTo ? new Date(nextTo) : null
    if (!nextFrom && !nextTo) activePreset.value = 'all'
  },
)

const invalidRange = computed(
  () => Boolean(fromDate.value && toDate.value && fromDate.value.getTime() > toDate.value.getTime()),
)

function syncOut(f: Date | null, t: Date | null) {
  if (f && t && f.getTime() > t.getTime()) return
  emit('update:from', f ? f.toISOString() : undefined)
  emit('update:to', t ? t.toISOString() : undefined)
}

function onManualFrom(val: Date | Date[] | Array<Date | null> | null | undefined) {
  fromDate.value = val instanceof Date ? val : null
  activePreset.value = fromDate.value || toDate.value ? 'custom' : 'all'
  syncOut(fromDate.value, toDate.value)
}

function onManualTo(val: Date | Date[] | Array<Date | null> | null | undefined) {
  if (val instanceof Date) {
    const end = new Date(val)
    if (end.getSeconds() === 0 && end.getMilliseconds() === 0) {
      end.setSeconds(59, 999)
    }
    toDate.value = end
  } else {
    toDate.value = null
  }
  activePreset.value = fromDate.value || toDate.value ? 'custom' : 'all'
  syncOut(fromDate.value, toDate.value)
}

function applyPreset(preset: 'all' | 'today' | '24h' | '7d' | '30d') {
  activePreset.value = preset
  if (preset === 'all') {
    fromDate.value = null
    toDate.value = null
    syncOut(null, null)
    return
  }
  const now = new Date()
  const end = new Date(now)
  end.setSeconds(59, 999)
  let start = new Date(now)

  if (preset === 'today') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  } else if (preset === '24h') {
    start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  } else if (preset === '7d') {
    start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  } else if (preset === '30d') {
    start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  }

  fromDate.value = start
  toDate.value = end
  syncOut(start, end)
}
</script>

<template>
  <div class="flex flex-col gap-2.5 rounded-control border border-border bg-surface-muted p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 text-caption font-semibold uppercase tracking-wider text-tertiary">
        <PhCalendarCheck class="size-3.5 text-accent" aria-hidden="true" />
        <span>Rentang Tanggal & Jam (WIB)</span>
      </div>

      <div class="flex flex-wrap items-center gap-1">
        <Button
          size="small"
          :severity="activePreset === 'all' ? 'contrast' : 'secondary'"
          :text="activePreset !== 'all'"
          class="h-7 px-2.5 text-caption"
          label="Semua Waktu"
          @click="applyPreset('all')"
        />
        <Button
          size="small"
          :severity="activePreset === 'today' ? 'contrast' : 'secondary'"
          :text="activePreset !== 'today'"
          class="h-7 px-2.5 text-caption"
          label="Hari Ini"
          @click="applyPreset('today')"
        />
        <Button
          size="small"
          :severity="activePreset === '24h' ? 'contrast' : 'secondary'"
          :text="activePreset !== '24h'"
          class="h-7 px-2.5 text-caption"
          label="24 Jam"
          @click="applyPreset('24h')"
        />
        <Button
          size="small"
          :severity="activePreset === '7d' ? 'contrast' : 'secondary'"
          :text="activePreset !== '7d'"
          class="h-7 px-2.5 text-caption"
          label="7 Hari"
          @click="applyPreset('7d')"
        />
        <Button
          size="small"
          :severity="activePreset === '30d' ? 'contrast' : 'secondary'"
          :text="activePreset !== '30d'"
          class="h-7 px-2.5 text-caption"
          label="30 Hari"
          @click="applyPreset('30d')"
        />
        <Button
          v-if="fromDate || toDate"
          v-tooltip.top="'Hapus filter waktu'"
          size="small"
          severity="secondary"
          text
          rounded
          class="size-7 p-0"
          aria-label="Hapus filter waktu"
          @click="applyPreset('all')"
        >
          <template #icon><PhArrowCounterClockwise class="size-3.5" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-1">
        <label for="ca-dt-from" class="text-caption text-secondary">Dari Tanggal & Jam</label>
        <DatePicker
          :model-value="fromDate"
          input-id="ca-dt-from"
          show-time
          hour-format="24"
          date-format="d M yy"
          show-icon
          show-button-bar
          placeholder="Pilih tanggal & jam mulai…"
          fluid
          @update:model-value="onManualFrom"
        />
      </div>

      <div class="flex min-w-0 flex-col gap-1">
        <label for="ca-dt-to" class="text-caption text-secondary">Sampai Tanggal & Jam</label>
        <DatePicker
          :model-value="toDate"
          input-id="ca-dt-to"
          show-time
          hour-format="24"
          date-format="d M yy"
          show-icon
          show-button-bar
          placeholder="Pilih tanggal & jam akhir…"
          fluid
          @update:model-value="onManualTo"
        />
      </div>
    </div>

    <Message v-if="invalidRange" severity="error" size="small" :closable="false">
      Waktu "Dari" tidak boleh melewati waktu "Sampai".
    </Message>
  </div>
</template>
