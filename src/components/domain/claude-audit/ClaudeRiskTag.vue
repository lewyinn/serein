<script setup lang="ts">
import Tag from 'primevue/tag'
import { computed } from 'vue'

import type { ClaudeRiskLevel, ClaudeSeatStatus } from '@/types/claude-audit'

const props = defineProps<{
  risk?: ClaudeRiskLevel
  seatStatus?: ClaudeSeatStatus
}>()

const riskMeta = computed(() => {
  if (props.risk === 'DANGER') return { label: 'Danger', severity: 'danger' as const }
  if (props.risk === 'WARNING') return { label: 'Warning', severity: 'warn' as const }
  return { label: 'Aman', severity: 'success' as const }
})

const seatMeta = computed(() => {
  switch (props.seatStatus) {
    case 'active_paid':
      return { label: 'Seat Lunas', severity: 'success' as const }
    case 'overdue_active':
      return { label: 'Seat Nunggak', severity: 'danger' as const }
    case 'inactive_sub':
      return { label: 'Langganan Nonaktif', severity: 'warn' as const }
    default:
      return { label: 'Belum Tertaut', severity: 'secondary' as const }
  }
})
</script>

<template>
  <Tag v-if="seatStatus" :value="seatMeta.label" :severity="seatMeta.severity" />
  <Tag v-else :value="riskMeta.label" :severity="riskMeta.severity" />
</template>
