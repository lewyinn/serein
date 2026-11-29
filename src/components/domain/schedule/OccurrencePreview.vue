<script setup lang="ts">
import { PhCalendarCheck } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Timeline from 'primevue/timeline'
import { computed } from 'vue'

import { useSchedulePreviewQuery } from '@/composables/schedule/useScheduleQueries'
import { formatDate, formatRelativeDay } from '@/lib/dates'
import type { OccurrencePreviewQuery } from '@/types/schedule'

const props = defineProps<{ query: OccurrencePreviewQuery | null }>()

const previewQuery = useSchedulePreviewQuery(() => props.query)
const ruleText = computed(() => previewQuery.data.value?.rule_text ?? '')
const dates = computed(() => previewQuery.data.value?.dates ?? [])
</script>

<template>
  <Card>
    <template #title>
      <span class="flex items-center gap-2 text-h2">
        <PhCalendarCheck class="size-4" aria-hidden="true" />
        Kejadian berikutnya
      </span>
    </template>
    <template #content>
      <div class="flex flex-col gap-3" aria-live="polite">
        <p v-if="!query" class="text-label text-tertiary">Lengkapi pola untuk melihat pratinjau.</p>
        <p v-else-if="previewQuery.isPending.value" class="text-label text-tertiary">Menghitung pratinjau…</p>
        <template v-else>
          <p v-if="ruleText" class="font-semibold">{{ ruleText }}</p>
          <p v-if="!dates.length" class="text-label text-tertiary">Tidak ada kejadian dalam rentang ini.</p>
          <Timeline v-else :value="dates" :pt="{ eventOpposite: { class: 'hidden' } }">
            <template #content="{ item }">
              <div class="flex flex-wrap items-baseline justify-between gap-2 pb-2">
                <span class="num">{{ formatDate(item) }}</span>
                <span class="text-caption text-tertiary">{{ formatRelativeDay(item) }}</span>
              </div>
            </template>
          </Timeline>
        </template>
      </div>
    </template>
  </Card>
</template>
