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
</script>

<template>
  <section class="flex h-full flex-col gap-4 rounded-hero bg-accent-2 p-6 text-on-accent-2" aria-labelledby="action-title">
    <h2 id="action-title" class="text-h2 font-bold">Perlu ditindak</h2>

    <ul v-if="items.length" class="flex flex-col divide-y divide-on-accent-2/15">
      <li v-for="item in items" :key="item.key">
        <RouterLink :to="item.to" class="flex items-center gap-3 rounded-control py-3 transition-opacity hover:opacity-80">
          <component :is="item.icon" weight="fill" class="size-5 shrink-0" aria-hidden="true" />
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="text-label font-bold">{{ item.label }}</span>
            <span v-if="item.detail" class="num truncate text-caption text-on-accent-2-muted">{{ item.detail }}</span>
          </span>
          <PhCaretRight class="size-4 shrink-0" aria-hidden="true" />
        </RouterLink>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-start justify-center gap-2">
      <PhCheckCircle weight="fill" class="size-8" aria-hidden="true" />
      <p class="text-body-lg font-semibold">Tidak ada yang perlu ditindak.</p>
      <p class="text-label text-on-accent-2-muted">Transaksi terkonfirmasi dan tidak ada tagihan yang terlambat.</p>
    </div>
  </section>
</template>
