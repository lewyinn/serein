<script setup lang="ts">
import { PhPlus, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import SelectButton from 'primevue/selectbutton'

import { formatRupiah, MINUS } from '@/lib/money'
import type { InvoiceFormTax, TaxMode } from '@/types/invoice'

const taxes = defineModel<InvoiceFormTax[]>({ required: true })

const props = withDefaults(defineProps<{ amounts?: Array<number | null>; errors?: Record<string, string | undefined>; disabled?: boolean }>(), {
  amounts: () => [],
  errors: () => ({}),
  disabled: false,
})

const modeOptions = [
  { label: 'Tambah', value: 'add' },
  { label: 'Potong', value: 'deduct' },
]
const taxPresets: Array<{ label: string; name: string; rate: string; mode: TaxMode }> = [
  { label: 'PPN 11%', name: 'PPN', rate: '11', mode: 'add' },
  { label: 'PPh 23 2%', name: 'PPh 23', rate: '2', mode: 'deduct' },
]

let taxSeq = 0
function addTax(name = '', rate = '', mode: TaxMode = 'add') {
  taxSeq += 1
  taxes.value = [...taxes.value, { key: `tx-${Date.now().toString(36)}-${taxSeq}`, name, rate, mode }]
}
function set<K extends keyof InvoiceFormTax>(idx: number, key: K, value: InvoiceFormTax[K]) {
  const current = taxes.value[idx]
  if (!current) return
  taxes.value = taxes.value.map((t, i) => (i === idx ? { ...current, [key]: value } : t))
}
function remove(idx: number) {
  taxes.value = taxes.value.filter((_, i) => i !== idx)
}
const rateNumber = (rate: string) => (rate === '' || Number.isNaN(Number(rate)) ? null : Number(rate))
const err = (idx: number, field: string) => props.errors[`taxes[${idx}].${field}`]
</script>

<template>
  <div class="flex flex-col gap-3">
    <p v-if="!taxes.length" class="text-label text-tertiary">Tanpa pajak. Tambahkan bila perlu.</p>
    <ul v-else class="flex flex-col gap-2">
      <li v-for="(t, idx) in taxes" :key="t.key" class="grid grid-cols-12 items-center gap-2">
        <InputText
          :model-value="t.name"
          :aria-label="`Nama pajak ${idx + 1}`"
          placeholder="Nama pajak"
          size="small"
          class="col-span-12 sm:col-span-4"
          :disabled="disabled"
          :invalid="!!err(idx, 'name')"
          @update:model-value="set(idx, 'name', $event ?? '')"
        />
        <InputNumber
          :model-value="rateNumber(t.rate)"
          locale="id-ID"
          suffix=" %"
          :min="0"
          :max="100"
          :max-fraction-digits="2"
          :aria-label="`Tarif pajak ${idx + 1}`"
          input-class="num w-full text-right"
          size="small"
          class="col-span-4 sm:col-span-2"
          :disabled="disabled"
          :invalid="!!err(idx, 'rate')"
          @update:model-value="set(idx, 'rate', $event === null || $event === undefined ? '' : String($event))"
        />
        <SelectButton
          :model-value="t.mode"
          :options="modeOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          size="small"
          :aria-label="`Jenis pajak ${idx + 1}`"
          class="col-span-5 sm:col-span-3"
          :disabled="disabled"
          @update:model-value="set(idx, 'mode', $event)"
        />
        <span class="num col-span-2 whitespace-nowrap text-right text-label sm:col-span-2">
          <template v-if="amounts[idx] !== null && amounts[idx] !== undefined">{{ t.mode === 'deduct' ? MINUS : '' }}{{ formatRupiah(amounts[idx]!) }}</template>
          <template v-else>—</template>
        </span>
        <Button
          v-if="!disabled"
          text
          rounded
          size="small"
          severity="secondary"
          class="col-span-1 justify-self-end"
          :aria-label="`Hapus pajak ${idx + 1}`"
          @click="remove(idx)"
        >
          <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
        </Button>
      </li>
    </ul>
    <div v-if="!disabled" class="flex flex-wrap gap-2">
      <Button
        v-for="p in taxPresets"
        :key="p.label"
        :label="p.label"
        size="small"
        severity="secondary"
        outlined
        @click="addTax(p.name, p.rate, p.mode)"
      />
      <Button label="Pajak lain" size="small" text @click="addTax('', '', 'add')">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>
  </div>
</template>
