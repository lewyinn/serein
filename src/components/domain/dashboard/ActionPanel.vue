<script setup lang="ts">
import { PhCaretRight, PhCheckCircle } from '@phosphor-icons/vue'
import type { Component } from 'vue'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

export interface ActionItem {
  key: string
  icon: Component
  label: string
  detail?: string
  to: RouteLocationRaw
}

defineProps<{ items: ActionItem[] }>()

function toneClass(key: string): string {
  if (key === 'pending') return 'bg-warning-soft text-warning'
  if (key === 'budget' || key === 'overdue') return 'bg-expense-soft text-expense'
  return 'bg-accent-soft text-accent'
}
</script>

<template>
  <section
    class="flex h-full flex-col gap-4 rounded-hero border border-border bg-surface p-6 shadow-xs"
    aria-labelledby="action-title"
  >
    <div class="flex items-center justify-between gap-2">
      <h2 id="action-title" class="text-h2 font-bold text-ink">Perlu ditindak</h2>
      <span
        v-if="items.length"
        class="inline-flex min-w-6 items-center justify-center rounded-chip bg-ink px-2 py-0.5 text-caption font-bold text-on-ink"
      >
        {{ items.length }}
      </span>
    </div>

    <ul v-if="items.length" class="flex flex-col gap-2.5">
      <li v-for="item in items" :key="item.key">
        <RouterLink
          :to="item.to"
          class="flex items-center gap-3 rounded-control border border-border/70 bg-canvas px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-muted"
        >
          <span :class="['flex size-9 shrink-0 items-center justify-center rounded-lg', toneClass(item.key)]">
            <component :is="item.icon" weight="fill" class="size-4" aria-hidden="true" />
          </span>
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="truncate text-label font-semibold text-ink">{{ item.label }}</span>
            <span v-if="item.detail" class="num truncate text-caption text-tertiary">{{ item.detail }}</span>
          </span>
          <PhCaretRight class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
        </RouterLink>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-start justify-center gap-2 rounded-card bg-canvas p-4">
      <PhCheckCircle weight="fill" class="size-7 text-income" aria-hidden="true" />
      <p class="text-label font-semibold text-ink">Semua terkendali rapi</p>
      <p class="text-caption text-secondary">Transaksi terkonfirmasi dan tidak ada tagihan yang terlambat.</p>
    </div>
  </section>
</template>
