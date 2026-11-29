<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import SettingsShell from '@/components/layout/SettingsShell.vue'
import { useCategoriesQuery } from '@/composables/category/useCategoryQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useUpdateSettingsMutation } from '@/composables/settings/useSettingsMutations'
import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'

const SEQ = /\{SEQ:([1-9]\d*)\}/

function isValidNumberFormat(format: string): boolean {
  const m = SEQ.exec(format.trim())
  return !!m && Number(m[1]) >= 1 && Number(m[1]) <= 12
}

function previewInvoiceNumber(format: string, seq = 1, date = new Date()): string {
  const trimmed = format.trim()
  const m = SEQ.exec(trimmed)
  const pad = (n: number, w: number) => String(n).padStart(w, '0')
  const withDate = trimmed
    .replaceAll('{YYYY}', pad(date.getFullYear(), 4))
    .replaceAll('{YY}', pad(date.getFullYear() % 100, 2))
    .replaceAll('{MM}', pad(date.getMonth() + 1, 2))
  return m ? withDate.replace(new RegExp(SEQ.source, 'g'), pad(seq, Number(m[1]))) : withDate
}

usePageHeader('Pengaturan', 'Invoice')
const toast = useAppToast()
const settingsQuery = useSettingsQuery()
const categoriesQuery = useCategoriesQuery({ kind: 'income' })
const updateMut = useUpdateSettingsMutation()
const formError = ref<string | null>(null)

const incomeCategories = computed(() => {
  const all = (categoriesQuery.data.value ?? []).filter((c) => !c.archived_at)
  const byId = new Map(all.map((c) => [c.id, c]))
  return all.map((c) => {
    const parent = c.parent_id ? byId.get(c.parent_id) : null
    return {
      label: parent ? `${parent.name} › ${c.name}` : c.name,
      value: c.id,
    }
  })
})

interface DefaultsForm {
  numberFormat: string
  dueDays: number | null
  notes: string
  terms: string
  incomeCategoryId: string | null
}
const defaultsForm = ref<DefaultsForm>({
  numberFormat: 'INV/{YYYY}/{MM}/{SEQ:4}',
  dueDays: 14,
  notes: 'Terima kasih atas kepercayaannya.',
  terms: 'Pembayaran maksimal sesuai tanggal jatuh tempo.',
  incomeCategoryId: null,
})
const defaultsInitial = ref(JSON.stringify(defaultsForm.value))
const defaultsSubmitted = ref(false)
const defaultsDirty = computed(() => JSON.stringify(defaultsForm.value) !== defaultsInitial.value)
const defaultsErrors = computed(() => ({
  numberFormat: isValidNumberFormat(defaultsForm.value.numberFormat ?? '')
    ? undefined
    : 'Wajib memuat {SEQ:n} (n = 1–12 digit), mis. INV/{YYYY}/{MM}/{SEQ:4}',
  dueDays: defaultsForm.value.dueDays !== null && defaultsForm.value.dueDays >= 0 && defaultsForm.value.dueDays <= 365 ? undefined : 'Isi 0–365 hari',
}))
const preview = computed(() => (isValidNumberFormat(defaultsForm.value.numberFormat ?? '') ? previewInvoiceNumber(defaultsForm.value.numberFormat) : '—'))

watch(
  () => settingsQuery.data.value,
  (s) => {
    if (!s) return
    defaultsForm.value = {
      numberFormat: s.invoice.number_format || 'INV/{YYYY}/{MM}/{SEQ:4}',
      dueDays: s.invoice.default_due_days ?? 14,
      notes: s.invoice.default_notes ?? '',
      terms: s.invoice.default_terms ?? '',
      incomeCategoryId: s.invoice.income_category_id ?? null,
    }
    defaultsInitial.value = JSON.stringify(defaultsForm.value)
  },
  { immediate: true },
)

async function saveDefaults() {
  defaultsSubmitted.value = true
  if (defaultsErrors.value.numberFormat || defaultsErrors.value.dueDays) return
  formError.value = null
  try {
    await updateMut.mutateAsync({
      invoice: {
        number_format: defaultsForm.value.numberFormat.trim(),
        default_due_days: Math.trunc(defaultsForm.value.dueDays ?? 14),
        default_notes: defaultsForm.value.notes.trim(),
        default_terms: defaultsForm.value.terms.trim(),
        income_category_id: defaultsForm.value.incomeCategoryId ?? null,
      },
    })
    defaultsInitial.value = JSON.stringify(defaultsForm.value)
    defaultsSubmitted.value = false
    toast.success('Pengaturan default invoice disimpan')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan default invoice'
  }
}

const showErr = (m: string | undefined) => (defaultsSubmitted.value ? m : undefined)
</script>

<template>
  <SettingsShell>
    <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

    <Card>
      <template #title><h2 class="text-h2">Penomoran & default</h2></template>
      <template #content>
        <form class="flex flex-col gap-4" novalidate @submit.prevent="saveDefaults">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex min-w-0 flex-col gap-1">
              <label for="si-format" class="text-label text-secondary">Format nomor</label>
              <InputText id="si-format" v-model="defaultsForm.numberFormat" class="font-mono" fluid :invalid="!!showErr(defaultsErrors.numberFormat)" />
              <small class="text-caption text-tertiary">
                Token: <span class="font-mono">{YYYY} {YY} {MM} {SEQ:4}</span> · contoh berikutnya:
                <span class="num font-mono text-ink">{{ preview }}</span>
              </small>
              <Message v-if="showErr(defaultsErrors.numberFormat)" severity="error" size="small" variant="simple">{{ defaultsErrors.numberFormat }}</Message>
            </div>
            <div class="flex min-w-0 flex-col gap-1">
              <label for="si-due" class="text-label text-secondary">Jatuh tempo default</label>
              <InputNumber v-model="defaultsForm.dueDays" input-id="si-due" :min="0" :max="365" suffix=" hari" fluid :invalid="!!showErr(defaultsErrors.dueDays)" />
              <Message v-if="showErr(defaultsErrors.dueDays)" severity="error" size="small" variant="simple">{{ defaultsErrors.dueDays }}</Message>
            </div>
          </div>
          <div class="flex flex-col gap-1">
            <label for="si-cat" class="text-label text-secondary">Kategori pemasukan untuk pembayaran invoice</label>
            <Select v-model="defaultsForm.incomeCategoryId" input-id="si-cat" :options="incomeCategories" option-label="label" option-value="value" placeholder="Default sistem" show-clear filter fluid />
          </div>
          <div class="flex flex-col gap-1">
            <label for="si-notes" class="text-label text-secondary">Catatan default</label>
            <Textarea id="si-notes" v-model="defaultsForm.notes" rows="2" auto-resize fluid />
          </div>
          <div class="flex flex-col gap-1">
            <label for="si-terms" class="text-label text-secondary">Syarat pembayaran default</label>
            <Textarea id="si-terms" v-model="defaultsForm.terms" rows="2" auto-resize fluid />
          </div>
          <div class="flex justify-end">
            <Button type="submit" label="Simpan" :loading="updateMut.isPending.value" :disabled="!defaultsDirty" />
          </div>
        </form>
      </template>
    </Card>
  </SettingsShell>
</template>
