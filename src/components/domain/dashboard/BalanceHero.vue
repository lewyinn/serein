<script setup lang="ts">
import {
  PhArrowDownRight,
  PhArrowUpRight,
  PhCaretRight,
  PhEye,
  PhEyeSlash,
  PhWallet,
} from '@phosphor-icons/vue'
import Skeleton from 'primevue/skeleton'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { accountTypeMeta } from '@/lib/accounts'
import { formatCompact, formatRupiah, MINUS } from '@/lib/money'
import { useUiStore } from '@/stores/ui'
import type { Account } from '@/types/account'

const props = withDefaults(
  defineProps<{
    title: string
    accounts: Account[]
    net: number
    periodLabel: string
    loading?: boolean
  }>(),
  { loading: false },
)

const ui = useUiStore()

const total = computed(() => props.accounts.reduce((sum, a) => sum + a.current_balance, 0))
const topAccounts = computed(() => [...props.accounts].sort((a, b) => b.current_balance - a.current_balance).slice(0, 3))
const hiddenCount = computed(() => Math.max(0, props.accounts.length - topAccounts.value.length))
const netText = computed(() => {
  const text = formatRupiah(Math.abs(props.net))
  if (props.net === 0) return text
  return `${props.net < 0 ? MINUS : '+'}${text}`
})

const MASKED = 'Rp ••••••••'
</script>

<template>
  <section
    class="relative flex h-full flex-col justify-between gap-6 overflow-hidden rounded-hero bg-linear-to-br from-accent via-accent-hover to-ink p-6 text-on-accent shadow-md sm:p-7"
    aria-labelledby="balance-title"
  >
    <!-- Ambient V2 Lime orb & subtle fintech arc -->
    <div class="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-accent-2/20 blur-2xl" aria-hidden="true" />
    <div class="pointer-events-none absolute -bottom-24 right-10 size-72 rounded-full border border-on-accent/10" aria-hidden="true" />

    <!-- Top row: title + eye-off toggle + Semua akun -->
    <div class="relative z-10 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 id="balance-title" class="flex items-center gap-2 text-label font-medium text-on-accent-muted">
          <PhWallet weight="fill" class="size-4 text-accent-2" aria-hidden="true" />
          <span>{{ title }}</span>
          <span v-if="accounts.length" class="text-caption text-on-accent-muted/80">({{ accounts.length }} Akun)</span>
        </h2>
        <button
          type="button"
          class="inline-flex size-7 items-center justify-center rounded-full bg-on-accent/15 text-on-accent transition-colors hover:bg-on-accent/25"
          :aria-label="ui.hideBalance ? 'Tampilkan saldo' : 'Sembunyikan saldo'"
          :aria-pressed="ui.hideBalance"
          @click="ui.toggleHideBalance()"
        >
          <PhEye v-if="ui.hideBalance" class="size-4" aria-hidden="true" />
          <PhEyeSlash v-else class="size-4" aria-hidden="true" />
        </button>
      </div>

      <RouterLink
        to="/dashboard/accounts"
        class="inline-flex items-center gap-1 rounded-chip bg-on-accent/15 px-3 py-1 text-caption font-semibold text-on-accent transition-colors hover:bg-on-accent/25"
      >
        <span>{{ hiddenCount ? `Semua akun (+${hiddenCount})` : 'Semua akun' }}</span>
        <PhCaretRight class="size-3.5" aria-hidden="true" />
      </RouterLink>
    </div>

    <!-- Center balance + Lime delta pill -->
    <div class="relative z-10 flex flex-wrap items-center gap-3">
      <Skeleton v-if="loading" height="3rem" width="16rem" />
      <p v-else class="num font-mono text-display font-bold tracking-tight text-on-accent sm:text-stat">
        {{ ui.hideBalance ? MASKED : formatRupiah(total) }}
      </p>
      <span
        v-if="!loading"
        class="inline-flex items-center gap-1 rounded-chip bg-accent-2 px-3 py-1 text-caption font-bold text-on-accent-2"
      >
        <component :is="net < 0 ? PhArrowDownRight : PhArrowUpRight" weight="bold" class="size-3.5 shrink-0" aria-hidden="true" />
        <span class="num">{{ ui.hideBalance ? '••••' : netText }}</span>
      </span>
      <span v-if="!loading" class="text-caption text-on-accent-muted">selisih {{ periodLabel }}</span>
    </div>

    <!-- Bottom row: 3 Glassmorphic Mini Account Cards -->
    <ul v-if="topAccounts.length" class="relative z-10 grid gap-3 sm:grid-cols-3">
      <li
        v-for="a in topAccounts"
        :key="a.id"
        class="flex min-w-0 flex-col justify-between gap-2.5 rounded-card border border-on-accent/20 bg-on-accent/12 p-3.5 backdrop-blur-sm transition-colors hover:bg-on-accent/18"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="flex min-w-0 items-center gap-2">
            <component :is="accountTypeMeta(a.type).icon" weight="fill" class="size-4 shrink-0 text-accent-2" aria-hidden="true" />
            <span class="truncate text-caption font-semibold text-on-accent">{{ a.name }}</span>
          </span>
          <span class="shrink-0 rounded-md bg-on-accent/15 px-1.5 py-0.5 text-caption text-on-accent-muted">
            {{ accountTypeMeta(a.type).label }}
          </span>
        </div>
        <p class="num font-mono text-label font-bold text-on-accent">
          {{ ui.hideBalance ? 'Rp •••••' : formatCompact(a.current_balance) }}
        </p>
      </li>
    </ul>

    <RouterLink
      v-else-if="!loading"
      to="/dashboard/accounts"
      class="relative z-10 self-start rounded-control text-label font-semibold text-accent-2 underline underline-offset-4"
    >
      Tambah akun pertama
    </RouterLink>
  </section>
</template>
