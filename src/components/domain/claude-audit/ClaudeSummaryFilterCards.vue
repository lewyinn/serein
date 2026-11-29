<script setup lang="ts">
import { PhChatText, PhClock, PhShieldWarning, PhWarning } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'

type SummaryMode = 'all' | 'danger' | 'warning' | 'unreviewed'

const props = defineProps<{
  summary: {
    total_count: number
    danger_count: number
    warning_count: number
    unreviewed_count: number
  }
  /** Kartu yang sedang menjadi filter aktif; null bila filter aktif tidak cocok dengan satu kartu pun. */
  active: SummaryMode | null
}>()

const emit = defineEmits<{ select: [mode: SummaryMode] }>()

const cards = computed(() => [
  {
    mode: 'all' as const,
    label: 'Semua Percakapan',
    hint: 'Di rentang tanggal ini',
    value: props.summary.total_count,
    icon: PhChatText,
    tileClass: 'bg-surface-muted text-ink',
    valueClass: 'text-ink',
  },
  {
    mode: 'danger' as const,
    label: 'Danger',
    hint: 'Pelanggaran berat, periksa dulu',
    value: props.summary.danger_count,
    icon: PhShieldWarning,
    tileClass: 'bg-expense-soft text-expense',
    valueClass: 'text-expense',
  },
  {
    mode: 'warning' as const,
    label: 'Warning',
    hint: 'Indikasi sharing akun atau pola janggal',
    value: props.summary.warning_count,
    icon: PhWarning,
    tileClass: 'bg-warning-soft text-warning',
    valueClass: 'text-warning',
  },
  {
    mode: 'unreviewed' as const,
    label: 'Belum Ditinjau',
    hint: 'Menunggu Anda periksa',
    value: props.summary.unreviewed_count,
    icon: PhClock,
    tileClass: 'bg-accent-soft text-accent-ink',
    valueClass: 'text-ink',
  },
])

function cardClass(isActive: boolean): string {
  const base = 'flex w-full cursor-pointer flex-col gap-3 rounded-card border bg-surface p-4 text-left transition-colors'
  return isActive ? `${base} border-accent ring-1 ring-accent` : `${base} border-border hover:border-border-strong`
}
</script>

<template>
  <div class="grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Filter cepat percakapan">
    <Button
      v-for="card in cards"
      :key="card.mode"
      unstyled
      :class="cardClass(active === card.mode)"
      :aria-pressed="active === card.mode"
      @click="emit('select', card.mode)"
    >
      <span class="flex w-full items-center justify-between gap-2">
        <span class="min-w-0 truncate text-label font-semibold text-secondary">{{ card.label }}</span>
        <span
          :class="['flex size-9 shrink-0 items-center justify-center rounded-control', card.tileClass]"
          aria-hidden="true"
        >
          <component :is="card.icon" class="size-5" weight="fill" />
        </span>
      </span>
      <span :class="['num font-mono text-h1 font-bold', card.valueClass]">
        {{ card.value.toLocaleString('id-ID') }}
      </span>
      <span class="text-caption text-tertiary">{{ card.hint }}</span>
    </Button>
  </div>
</template>
