<script setup lang="ts">
import { PhFileText } from '@phosphor-icons/vue'
import Card from 'primevue/card'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { formatCompact } from '@/lib/money'
import { invoiceStatusTag } from '@/lib/tags'

const props = defineProps<{ number: string; customer?: string; status: string; amount: number }>()
const tag = computed(() => invoiceStatusTag(props.status))
</script>

<template>
  <Card>
    <template #content>
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-3">
          <span class="flex items-center gap-2 text-caption text-secondary">
            <PhFileText class="size-4" aria-hidden="true" />
            Invoice
          </span>
          <Tag :severity="tag.severity" :value="tag.label">
            <template #icon>
              <component :is="tag.icon" v-if="tag.icon" class="size-3" aria-hidden="true" />
            </template>
          </Tag>
        </div>
        <span class="font-mono text-label">{{ number }}</span>
        <div class="flex items-baseline justify-between gap-3">
          <span v-if="customer" class="truncate text-caption text-tertiary">{{ customer }}</span>
          <span class="num text-h2">{{ formatCompact(amount) }}</span>
        </div>
      </div>
    </template>
  </Card>
</template>
