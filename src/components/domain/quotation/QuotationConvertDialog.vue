<script setup lang="ts">
import Big from 'big.js'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { computed, ref, watch } from 'vue'

import { useConvertQuotationMutation } from '@/composables/quotation/useQuotationMutations'
import { formatRupiah } from '@/lib/money'
import type { Quotation, QuotationConvertResult } from '@/types/quotation'

const props = defineProps<{ visible: boolean; quotation: Quotation }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; converted: [result: QuotationConvertResult] }>()

const convertMut = useConvertQuotationMutation()

const createProject = ref(true)
const mode = ref<'full' | 'dp'>('full')
const dpPercent = ref<number | null>(50)
const formError = ref<string | null>(null)
const submitted = ref(false)

const modeOptions = [
  { label: 'Tagih penuh', value: 'full' },
  { label: 'DP dulu', value: 'dp' },
]
const hasProject = computed(() => !!props.quotation.project_id)

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    createProject.value = !hasProject.value
    mode.value = 'full'
    dpPercent.value = 50
    formError.value = null
    submitted.value = false
  },
)

/** InputNumber dibatasi 2 desimal; ubah ke string desimal agar tidak dihitung sebagai float. */
const dpString = computed(() => (dpPercent.value === null ? '' : dpPercent.value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')))
const dpError = computed(() => {
  if (mode.value !== 'dp') return null
  const v = dpPercent.value
  return v !== null && v > 0 && v <= 100 ? null : 'Isi persentase DP 1–100'
})
/** Pratinjau nominal DP; angka final tetap dari server. */
const dpAmount = computed(() => {
  if (mode.value !== 'dp' || dpError.value || !dpString.value) return null
  return new Big(props.quotation.total).times(dpString.value).div(100).round(0, Big.roundHalfUp).toNumber()
})

async function submit() {
  submitted.value = true
  if (dpError.value || convertMut.isPending.value) return
  formError.value = null
  try {
    const result = await convertMut.mutateAsync({
      id: props.quotation.id,
      body: {
        create_project: !hasProject.value && createProject.value,
        dp_percent: mode.value === 'dp' ? dpString.value : undefined,
      },
    })
    emit('converted', result)
    emit('update:visible', false)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal mengonversi quotation'
  }
}
</script>

<template>
  <Dialog :visible="visible" modal dismissable-mask header="Jadikan invoice" class="w-full max-w-md" @update:visible="emit('update:visible', $event)">
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <p class="text-secondary">
        Serein membuat draft invoice dari quotation {{ quotation.number ?? '' }} senilai
        <span class="num font-semibold text-ink">{{ formatRupiah(quotation.total) }}</span>.
      </p>
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div v-if="hasProject" class="text-label text-secondary">Invoice otomatis masuk ke project yang sudah terhubung.</div>
      <label v-else class="flex items-start gap-2 text-label">
        <Checkbox v-model="createProject" binary input-id="qc-project" />
        <span class="flex flex-col">
          <span>Buat project baru</span>
          <span class="text-caption text-tertiary">Nilai kontraknya diisi total quotation.</span>
        </span>
      </label>

      <div class="flex flex-col gap-2">
        <span id="qc-mode" class="text-label text-secondary">Penagihan</span>
        <SelectButton
          v-model="mode"
          :options="modeOptions"
          option-label="label"
          option-value="value"
          :allow-empty="false"
          aria-labelledby="qc-mode"
          class="w-full"
          :pt="{ pcToggleButton: { root: { class: 'flex-1' } } }"
        />
        <template v-if="mode === 'dp'">
          <label for="qc-dp" class="text-label text-secondary">Persentase DP</label>
          <InputNumber
            v-model="dpPercent"
            input-id="qc-dp"
            locale="id-ID"
            suffix=" %"
            :min="0"
            :max="100"
            :max-fraction-digits="2"
            input-class="num"
            fluid
            :invalid="submitted && !!dpError"
          />
          <Message v-if="submitted && dpError" severity="error" size="small" variant="simple">{{ dpError }}</Message>
          <p v-if="dpAmount !== null" class="text-caption text-tertiary">
            Invoice DP sekitar <span class="num text-secondary">{{ formatRupiah(dpAmount) }}</span>. Sisanya ditagih lewat invoice berikutnya.
          </p>
        </template>
        <p v-else class="text-caption text-tertiary">Semua item, diskon, dan pajak disalin ke invoice.</p>
      </div>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="convertMut.isPending.value" @click="emit('update:visible', false)" />
        <Button type="submit" label="Buat invoice" :loading="convertMut.isPending.value" />
      </div>
    </form>
  </Dialog>
</template>
