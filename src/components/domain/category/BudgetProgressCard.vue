<script setup lang="ts">
import { PhCheckCircle, PhFire, PhWarning } from '@phosphor-icons/vue'
import ProgressBar from 'primevue/progressbar'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { categoryIcon } from '@/lib/category-icons'
import { formatRupiah } from '@/lib/money'
import type { BudgetStatus, CategoryBudgetItem } from '@/types/category'

const { items, maxItems = 0, clickable = false } = defineProps<{
  items: CategoryBudgetItem[]
  maxItems?: number
  clickable?: boolean
}>()

const emit = defineEmits<{
  select: [item: CategoryBudgetItem]
}>()

const visibleItems = computed(() => (maxItems > 0 ? items.slice(0, maxItems) : items))

function statusMeta(status: BudgetStatus) {
  if (status === 'exceeded') {
    return { label: 'Melewati', severity: 'danger' as const, barClass: 'bg-expense', icon: PhFire }
  }
  if (status === 'warning') {
    return { label: 'Hampir penuh', severity: 'warn' as const, barClass: 'bg-warning', icon: PhWarning }
  }
  return { label: 'Aman', severity: 'success' as const, barClass: 'bg-income', icon: PhCheckCircle }
}
</script>

<template>
  <ul class="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
    <li v-for="item in visibleItems" :key="item.category_id" class="min-w-0">
      <component
        :is="clickable ? 'a' : 'div'"
        :href="clickable ? '#' : undefined"
        :class="[
          'flex h-full flex-col justify-between gap-3 rounded-card border border-border/70 bg-canvas p-4 transition-colors',
          clickable && 'hover:border-border-strong hover:bg-surface-muted',
        ]"
        @click.prevent="clickable && emit('select', item)"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <component
              :is="categoryIcon(item.icon)"
              class="size-4 shrink-0"
              :style="{ color: item.color || undefined }"
              aria-hidden="true"
            />
            <span class="truncate text-label font-bold text-ink">{{ item.name }}</span>
          </div>
          <Tag :severity="statusMeta(item.status).severity" :value="`${item.usage_pct}%`" class="shrink-0" />
        </div>

        <ProgressBar
          :value="Math.min(item.usage_pct, 100)"
          :show-value="false"
          :aria-label="`Pemakaian budget ${item.name} ${item.usage_pct}%`"
          :pt="{
            root: { class: 'h-1.5 rounded-full bg-surface-sunken' },
            value: { class: ['rounded-full transition-all', statusMeta(item.status).barClass] },
          }"
        />

        <div class="flex items-baseline justify-between gap-2 text-caption">
          <span class="num font-mono font-bold text-ink">{{ formatRupiah(item.spent) }}</span>
          <span class="num truncate text-tertiary">dari {{ formatRupiah(item.monthly_budget) }}</span>
        </div>
      </component>
    </li>
  </ul>
</template>
