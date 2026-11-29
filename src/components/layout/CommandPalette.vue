<script setup lang="ts">
import { PhArrowsLeftRight, PhFileText } from '@phosphor-icons/vue'
import Dialog from 'primevue/dialog'
import Listbox from 'primevue/listbox'
import { type Component, computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { usePermission } from '@/composables/common/usePermission'
import { useInvoicesQuery } from '@/composables/invoice/useInvoiceQueries'
import { useTransactionsQuery } from '@/composables/transaction/useTransactionQueries'
import { formatRupiah } from '@/lib/money'
import { useUiStore } from '@/stores/ui'

import { ALL_NAV_ITEMS } from './navigation'

interface PaletteOption {
  key: string
  label: string
  hint?: string
  to: string
  icon: Component
  match?: string
}

const ui = useUiStore()
const router = useRouter()
const { can } = usePermission()

const query = ref('')
const q = computed(() => query.value.trim().toLowerCase())
const searching = computed(() => q.value.length >= 2)

const txQuery = useTransactionsQuery(
  () => ({ q: q.value, limit: 5 }),
  () => ui.commandPaletteOpen && searching.value && can('finance.read'),
)
const invQuery = useInvoicesQuery(
  () => ({ q: q.value, limit: 5 }),
  () => ui.commandPaletteOpen && searching.value && can('invoice.read'),
)

const pageOptions = computed<PaletteOption[]>(() =>
  ALL_NAV_ITEMS.filter((item) => !item.permission || can(item.permission)).map((item) => ({
    key: item.to,
    label: item.label,
    hint: item.moduleLabel,
    to: item.to,
    icon: item.icon,
    match: `${item.moduleLabel} ${item.label}`,
  })),
)

const groups = computed(() => {
  const list: Array<{ label: string; items: PaletteOption[] }> = [{ label: 'Halaman', items: pageOptions.value }]
  if (!searching.value) return list
  const match = query.value.trim()
  const tx = (txQuery.data.value?.data ?? []).map<PaletteOption>((t) => ({
    key: `tx-${t.id}`,
    label: t.description || t.category_name || 'Transaksi',
    hint: formatRupiah(t.amount),
    to: `/dashboard/transactions?q=${encodeURIComponent(match)}`,
    icon: PhArrowsLeftRight,
    match,
  }))
  const inv = (invQuery.data.value?.data ?? []).map<PaletteOption>((i) => ({
    key: `inv-${i.id}`,
    label: `${i.number || 'Draft'} · ${i.customer.name}`,
    hint: formatRupiah(i.amount_due),
    to: `/dashboard/invoices/${i.id}`,
    icon: PhFileText,
    match,
  }))
  if (tx.length) list.push({ label: 'Transaksi', items: tx })
  if (inv.length) list.push({ label: 'Invoice', items: inv })
  return list
})

const selected = ref<PaletteOption | null>(null)

function go(option: PaletteOption | null) {
  if (!option) return
  ui.commandPaletteOpen = false
  void router.push(option.to)
}

watch(
  () => ui.commandPaletteOpen,
  (open) => {
    if (!open) {
      query.value = ''
      selected.value = null
    }
  },
)
</script>

<template>
  <Dialog
    v-model:visible="ui.commandPaletteOpen"
    modal
    dismissable-mask
    :show-header="false"
    position="top"
    class="mt-16 w-full max-w-xl"
    :pt="{ content: { class: 'p-2' } }"
    aria-label="Cari halaman, transaksi, atau invoice"
  >
    <Listbox
      v-model="selected"
      :options="groups"
      option-label="label"
      option-group-label="label"
      option-group-children="items"
      :filter-fields="['label', 'match']"
      filter
      filter-placeholder="Cari halaman, transaksi, invoice…"
      empty-filter-message="Tidak ada hasil"
      scroll-height="22rem"
      class="w-full border-0"
      @filter="query = $event.value"
      @change="go($event.value)"
    >
      <template #optiongroup="{ option }">
        <span class="text-caption uppercase tracking-wider text-tertiary">{{ option.label }}</span>
      </template>
      <template #option="{ option }">
        <div class="flex w-full min-w-0 items-center gap-3">
          <component :is="option.icon" class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
          <span class="truncate">{{ option.label }}</span>
          <span v-if="option.hint" class="num ml-auto shrink-0 text-caption text-tertiary">{{ option.hint }}</span>
        </div>
      </template>
    </Listbox>
  </Dialog>
</template>
