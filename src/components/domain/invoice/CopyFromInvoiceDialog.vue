<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import Listbox from 'primevue/listbox'
import { computed, ref, watch } from 'vue'

import { useInvoiceQuery, useInvoicesQuery } from '@/composables/invoice/useInvoiceQueries'
import { formatDate } from '@/lib/dates'
import { formatRupiah } from '@/lib/money'
import type { Invoice } from '@/types/invoice'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{
  'update:visible': [value: boolean]
  apply: [payload: { source: Invoice; issuer: boolean; customer: boolean; items: boolean }]
}>()

const listQuery = useInvoicesQuery({ limit: 50 })
const invoices = computed(() => listQuery.data.value?.data ?? [])

const options = computed(() =>
  invoices.value.map((i) => ({
    value: i.id,
    label: `${i.number ?? 'DRAFT'} · ${i.customer?.name ?? '—'}`,
    hint: `${formatDate(i.issue_date)} · ${formatRupiah(i.total)}`,
  })),
)
const selectedId = ref<string | null>(null)
const detailQuery = useInvoiceQuery(selectedId)
const source = computed(() => detailQuery.data.value?.invoice ?? invoices.value.find((i) => i.id === selectedId.value) ?? null)
const parts = ref({ issuer: true, customer: true, items: false })
watch(selectedId, () => (parts.value = { issuer: true, customer: true, items: false }))
watch(
  () => props.visible,
  (open) => {
    if (!open) selectedId.value = null
  },
)

function apply() {
  if (!source.value) return
  emit('apply', { source: source.value, ...parts.value })
  emit('update:visible', false)
}
</script>

<template>
  <Dialog :visible="visible" modal dismissable-mask header="Salin dari invoice sebelumnya" class="w-full max-w-lg" @update:visible="emit('update:visible', $event)">
    <div class="flex flex-col gap-4">
      <p v-if="!options.length" class="text-label text-tertiary">Belum ada invoice sebelumnya.</p>
      <Listbox
        v-else
        v-model="selectedId"
        :options="options"
        option-label="label"
        option-value="value"
        filter
        filter-placeholder="Cari nomor atau pelanggan"
        list-style="max-height: 16rem"
        aria-label="Pilih invoice sumber"
      >
        <template #option="{ option }">
          <div class="flex w-full flex-col">
            <span class="num">{{ option.label }}</span>
            <span class="text-caption text-tertiary">{{ option.hint }}</span>
          </div>
        </template>
      </Listbox>

      <fieldset v-if="selectedId" class="flex flex-wrap gap-4">
        <legend class="mb-2 text-label text-secondary">Bagian yang disalin</legend>
        <label class="flex items-center gap-2 text-label"><Checkbox v-model="parts.issuer" binary input-id="cp-issuer" /> Dari</label>
        <label class="flex items-center gap-2 text-label"><Checkbox v-model="parts.customer" binary input-id="cp-customer" /> Kepada</label>
        <label class="flex items-center gap-2 text-label"><Checkbox v-model="parts.items" binary input-id="cp-items" /> Item</label>
      </fieldset>
    </div>
    <template #footer>
      <Button label="Batal" severity="secondary" outlined @click="emit('update:visible', false)" />
      <Button
        label="Salin"
        :loading="detailQuery.isPending.value && !!selectedId"
        :disabled="!source || !(parts.issuer || parts.customer || parts.items)"
        @click="apply"
      />
    </template>
  </Dialog>
</template>
