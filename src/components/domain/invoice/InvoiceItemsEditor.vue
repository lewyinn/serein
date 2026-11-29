<script setup lang="ts">
import { PhDotsSixVertical, PhPlus, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTableRowReorderEvent } from 'primevue/datatable'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import { nextTick } from 'vue'

import CatalogPicker from '@/components/domain/catalog/CatalogPicker.vue'
import { formatNumber } from '@/lib/money'
import type { CatalogService } from '@/types/bizops'
import type { InvoiceFormItem } from '@/types/invoice'

const items = defineModel<InvoiceFormItem[]>({ required: true })

const props = withDefaults(defineProps<{ amounts?: Array<number | null>; errors?: Record<string, string | undefined>; disabled?: boolean }>(), {
  amounts: () => [],
  errors: () => ({}),
  disabled: false,
})

let itemSeq = 0
function createItem(): InvoiceFormItem {
  itemSeq += 1
  return { key: `it-${Date.now().toString(36)}-${itemSeq}`, description: '', qty: '1', unit: '', unitPrice: null }
}

function set<K extends keyof InvoiceFormItem>(idx: number, key: K, value: InvoiceFormItem[K]) {
  const current = items.value[idx]
  if (!current) return
  items.value = items.value.map((it, i) => (i === idx ? { ...current, [key]: value } : it))
}
function remove(idx: number) {
  items.value = items.value.filter((_, i) => i !== idx)
}
/** Isi deskripsi, satuan, dan harga baris dari item katalog. Qty tetap. */
function applyCatalog(idx: number, svc: CatalogService) {
  const current = items.value[idx]
  if (!current) return
  const description = svc.description ? `${svc.name} – ${svc.description}` : svc.name
  const next = { ...current, description, unit: svc.unit, unitPrice: svc.unit_price, serviceId: svc.id }
  items.value = items.value.map((it, i) => (i === idx ? next : it))
}
function qtyNumber(qty: string): number | null {
  const n = Number((qty ?? '').replace(',', '.'))
  return qty === '' || Number.isNaN(n) ? null : n
}

async function addRow() {
  items.value = [...items.value, createItem()]
  await nextTick()
  const inputs = document.querySelectorAll<HTMLInputElement>('[data-item-desc]')
  inputs[inputs.length - 1]?.focus()
}
function onEnter(idx: number, event: KeyboardEvent) {
  if (event.isComposing || idx !== items.value.length - 1) return
  event.preventDefault()
  void addRow()
}
function onReorder(event: DataTableRowReorderEvent) {
  const next = [...items.value]
  const [moved] = next.splice(event.dragIndex, 1)
  if (!moved) return
  next.splice(event.dropIndex, 0, moved)
  items.value = next
}
const err = (idx: number, field: string) => props.errors[`items[${idx}].${field}`]
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="min-w-0 overflow-x-auto">
      <DataTable
        :value="items.map((it, i) => ({ ...it, _idx: i }))"
        data-key="key"
        :reorderable-rows="!disabled"
        size="small"
        :pt="{ table: { class: 'min-w-160' } }"
        @row-reorder="onReorder"
      >
        <Column v-if="!disabled" row-reorder header-class="w-8" :pt="{ rowReorderIcon: { class: 'hidden' } }">
          <template #rowreordericon>
            <PhDotsSixVertical class="size-4 cursor-grab text-tertiary" aria-label="Seret untuk mengurutkan" />
          </template>
        </Column>
        <Column v-if="!disabled" header-class="w-10">
          <template #body="{ data }">
            <CatalogPicker :aria-label="`Ambil item ${data._idx + 1} dari katalog`" @pick="applyCatalog(data._idx, $event)" />
          </template>
        </Column>
        <Column header="Deskripsi">
          <template #body="{ data }">
            <InputText
              :model-value="data.description"
              data-item-desc
              :aria-label="`Deskripsi item ${data._idx + 1}`"
              placeholder="mis. Desain halaman utama"
              fluid
              size="small"
              :disabled="disabled"
              :invalid="!!err(data._idx, 'description')"
              @update:model-value="set(data._idx, 'description', $event ?? '')"
            />
          </template>
        </Column>
        <Column header="Qty" header-class="w-24">
          <template #body="{ data }">
            <InputNumber
              :model-value="qtyNumber(data.qty)"
              locale="id-ID"
              :min="0"
              :max-fraction-digits="2"
              :aria-label="`Qty item ${data._idx + 1}`"
              input-class="num w-20 text-right"
              size="small"
              :disabled="disabled"
              :invalid="!!err(data._idx, 'qty')"
              @update:model-value="set(data._idx, 'qty', $event === null || $event === undefined ? '' : String($event))"
            />
          </template>
        </Column>
        <Column header="Satuan" header-class="w-24">
          <template #body="{ data }">
            <InputText
              :model-value="data.unit"
              :aria-label="`Satuan item ${data._idx + 1}`"
              placeholder="jam"
              class="w-20"
              size="small"
              :disabled="disabled"
              @update:model-value="set(data._idx, 'unit', $event ?? '')"
            />
          </template>
        </Column>
        <Column header="Harga" header-class="w-40">
          <template #body="{ data }">
            <InputNumber
              :model-value="data.unitPrice"
              locale="id-ID"
              prefix="Rp "
              :min="0"
              :max-fraction-digits="0"
              :aria-label="`Harga item ${data._idx + 1}`"
              input-class="num w-36 text-right"
              size="small"
              :disabled="disabled"
              :invalid="!!err(data._idx, 'unitPrice')"
              @update:model-value="set(data._idx, 'unitPrice', $event ?? null)"
              @keydown.enter="onEnter(data._idx, $event)"
            />
          </template>
        </Column>
        <Column header="Jumlah" header-class="w-32" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data }">
            <span class="num whitespace-nowrap">{{ amounts[data._idx] === null || amounts[data._idx] === undefined ? '—' : formatNumber(amounts[data._idx]!) }}</span>
          </template>
        </Column>
        <Column v-if="!disabled" header-class="w-10">
          <template #body="{ data }">
            <Button
              text
              rounded
              size="small"
              severity="secondary"
              :aria-label="`Hapus item ${data._idx + 1}`"
              :disabled="items.length <= 1"
              @click="remove(data._idx)"
            >
              <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
            </Button>
          </template>
        </Column>
      </DataTable>
    </div>
    <Button v-if="!disabled" label="Tambah item" text size="small" class="self-start" @click="addRow">
      <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
    </Button>
  </div>
</template>
