<script setup lang="ts">
import { PhArrowDownRight, PhArrowUpRight, PhWallet } from '@phosphor-icons/vue'
import Skeleton from 'primevue/skeleton'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

import { accountTypeMeta } from '@/lib/accounts'
import { formatCompact, formatRupiah, MINUS } from '@/lib/money'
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

const total = computed(() => props.accounts.reduce((sum, a) => sum + a.current_balance, 0))
const topAccounts = computed(() => [...props.accounts].sort((a, b) => b.current_balance - a.current_balance).slice(0, 3))
const hiddenCount = computed(() => Math.max(0, props.accounts.length - topAccounts.value.length))
const netText = computed(() => {
  const text = formatRupiah(Math.abs(props.net))
  if (props.net === 0) return text
  return `${props.net < 0 ? MINUS : '+'}${text}`
})
</script>

<template>
  <section class="flex h-full flex-col justify-between gap-8 rounded-hero bg-accent p-6 text-on-accent sm:p-8" aria-labelledby="balance-title">
    <div class="flex flex-col gap-2">
      <h2 id="balance-title" class="flex items-center gap-2 text-label text-on-accent-muted">
        <PhWallet weight="fill" class="size-5" aria-hidden="true" />
        {{ title }}
      </h2>
      <Skeleton v-if="loading" height="3rem" width="16rem" />
      <p v-else class="num text-display font-bold sm:text-display-xl">{{ formatRupiah(total) }}</p>
      <p class="flex flex-wrap items-center gap-x-1.5 text-label text-on-accent-muted">
        <component :is="net < 0 ? PhArrowDownRight : PhArrowUpRight" class="size-4 shrink-0" aria-hidden="true" />
        <span class="num font-bold text-on-accent">{{ netText }}</span>
        <span>selisih masuk dan keluar, {{ periodLabel }}</span>
      </p>
    </div>

    <div v-if="topAccounts.length" class="flex flex-col gap-3 border-t border-on-accent/20 pt-4">
      <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        <li v-for="a in topAccounts" :key="a.id" class="flex min-w-0 items-center gap-3">
          <component :is="accountTypeMeta(a.type).icon" weight="fill" class="size-5 shrink-0 text-on-accent-muted" aria-hidden="true" />
          <span class="flex min-w-0 flex-col">
            <span class="truncate text-caption text-on-accent-muted">{{ a.name }}</span>
            <span class="num text-label font-bold">{{ formatCompact(a.current_balance) }}</span>
          </span>
        </li>
      </ul>
      <RouterLink to="/dashboard/accounts" class="self-start rounded-control text-label font-semibold underline underline-offset-4">
        {{ hiddenCount ? `Lihat ${hiddenCount} akun lainnya` : 'Kelola akun' }}
      </RouterLink>
    </div>
    <RouterLink v-else-if="!loading" to="/dashboard/accounts" class="self-start rounded-control text-label font-semibold underline underline-offset-4">
      Tambah akun pertama
    </RouterLink>
  </section>
</template>
