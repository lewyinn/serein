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
  <ul class="flex flex-col gap-3">
    <li v-for="item in visibleItems" :key="item.category_id" class="min-w-0">
      <component
        :is="clickable ? 'a' : 'div'"
        :href="clickable ? '#' : undefined"
        :class="[
          'flex flex-col gap-2 rounded-control border border-border bg-surface-muted p-3.5 transition-colors',
          clickable && 'hover:border-border-strong hover:bg-surface-sunken',
        ]"
        @click.prevent="clickable && emit('select', item)"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            <component
              :is="categoryIcon(item.icon)"
              class="size-4 shrink-0"
              :style="{ color: item.color || undefined }"
              aria-hidden="true"
            />
            <span class="truncate font-semibold text-ink">{{ item.name }}</span>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <Tag :severity="statusMeta(item.status).severity" :value="`${item.usage_pct}%`" />
            <Tag v-if="item.status !== 'safe'" :severity="statusMeta(item.status).severity" :value="statusMeta(item.status).label" />
          </div>
        </div>

        <ProgressBar
          :value="Math.min(item.usage_pct, 100)"
          :show-value="false"
          :aria-label="`Pemakaian budget ${item.name} ${item.usage_pct}%`"
          :pt="{
            root: { class: 'h-2 rounded-full bg-surface-sunken' },
            value: { class: ['rounded-full transition-all', statusMeta(item.status).barClass] },
          }"
        />

        <div class="flex flex-wrap items-center justify-between gap-2 text-caption">
          <span class="num text-secondary">
            Terpakai <strong class="font-semibold text-ink">{{ formatRupiah(item.spent) }}</strong> dari {{ formatRupiah(item.monthly_budget) }}
          </span>
          <span :class="['num font-semibold', item.remaining < 0 ? 'text-expense' : 'text-secondary']">
            {{ item.remaining < 0 ? `Lebih ${formatRupiah(Math.abs(item.remaining))}` : `Sisa ${formatRupiah(item.remaining)}` }}
          </span>
        </div>
      </component>
    </li>
  </ul>
</template>
