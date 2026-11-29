<script setup lang="ts">
import { PhCheck } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'

import BusinessSelect from '@/components/domain/business/BusinessSelect.vue'
import { useCreateAccountMutation, useUpdateAccountMutation } from '@/composables/account/useAccountMutations'
import { useSeparatedAccounts } from '@/composables/account/useAccountQueries'
import { ACCOUNT_TYPES } from '@/lib/accounts'
import { entityColors } from '@/lib/chart'
import { parseApiDate, toApiDate } from '@/lib/dates'
import { ApiError } from '@/types/common'
import type { Account, AccountForm, AccountUsageScope } from '@/types/account'

const props = defineProps<{ visible: boolean; account: Account | null }>()
const emit = defineEmits<{ 'update:visible': [value: boolean]; saved: [account: Account] }>()

const createMut = useCreateAccountMutation()
const updateMut = useUpdateAccountMutation()
const separated = useSeparatedAccounts()
const palette = entityColors()
const colorOptions = palette.map((c, i) => ({ value: c, label: `Warna ${i + 1}` }))

const usageOptions: Array<{ label: string; value: AccountUsageScope; hint: string }> = [
  { label: 'Semua workspace', value: 'shared', hint: 'Muncul di pribadi dan semua bisnis' },
  { label: 'Khusus pribadi', value: 'personal', hint: 'Hanya untuk keuangan pribadi' },
  { label: 'Khusus bisnis', value: 'business', hint: 'Hanya untuk bisnis, pilih satu atau semua bisnis' },
]

function emptyForm(): AccountForm {
  return {
    name: '',
    type: 'bank',
    openingBalance: 0,
    openingDate: new Date(),
    color: palette[0] ?? '',
    notes: '',
    usageScope: 'shared',
    businessId: null,
  }
}

const form = ref<AccountForm>(emptyForm())
const submitted = ref(false)
const serverErrors = ref<Record<string, string>>({})
const errors = computed(() => ({
  name: form.value.name?.trim() && form.value.name.trim().length <= 60 ? undefined : 'Nama akun wajib diisi (maks 60 karakter)',
  type: form.value.type ? undefined : 'Pilih jenis akun',
  openingBalance: undefined,
}))

const formError = ref<string | null>(null)
const isEdit = computed(() => !!props.account)
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value)
const show = (msg: string | undefined) => (submitted.value ? msg : undefined)
/** Pilihan pemakaian tampil di mode terpisah, atau bila akun ini sudah dikhususkan. */
const showUsage = computed(() => separated.value || (!!props.account?.usage_scope && props.account.usage_scope !== 'shared'))

watch(
  () => props.visible,
  (open) => {
    if (!open) return
    formError.value = null
    serverErrors.value = {}
    submitted.value = false
    const a = props.account
    form.value = a
      ? {
          name: a.name,
          type: a.type,
          openingBalance: a.opening_balance,
          openingDate: parseApiDate(a.opening_date),
          color: a.color || palette[0] || '',
          notes: a.notes ?? '',
          usageScope: a.usage_scope ?? 'shared',
          businessId: a.business_id ?? null,
        }
      : emptyForm()
  },
  { immediate: true },
)

watch(
  () => [form.value.usageScope, form.value.businessId],
  () => {
    serverErrors.value = {}
  },
)

async function submit() {
  submitted.value = true
  if (errors.value.name || errors.value.type) return
  const v = form.value
  formError.value = null
  serverErrors.value = {}
  const opening = Math.trunc(v.openingBalance ?? 0)
  const isBusiness = v.usageScope === 'business'
  try {
    const saved = props.account
      ? await updateMut.mutateAsync({
          id: props.account.id,
          body: {
            name: v.name.trim(),
            type: v.type,
            opening_balance: opening,
            opening_date: v.openingDate ? toApiDate(v.openingDate) : undefined,
            color: v.color || props.account.color,
            notes: v.notes.trim(),
            ...(showUsage.value ? { usage_scope: v.usageScope, business_id: isBusiness ? (v.businessId ?? '') : undefined } : {}),
          },
        })
      : await createMut.mutateAsync({
          name: v.name.trim(),
          type: v.type,
          opening_balance: opening,
          opening_date: v.openingDate ? toApiDate(v.openingDate) : toApiDate(new Date()),
          color: v.color || palette[0] || '',
          notes: v.notes.trim(),
          ...(showUsage.value ? { usage_scope: v.usageScope, business_id: isBusiness ? v.businessId : null } : {}),
        })
    emit('saved', saved)
    emit('update:visible', false)
  } catch (err) {
    if (err instanceof ApiError && err.fieldErrors.length) {
      serverErrors.value = Object.fromEntries(err.fieldErrors.map((f) => [f.field, f.message]))
    }
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan akun'
  }
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    dismissable-mask
    :header="isEdit ? 'Ubah akun' : 'Tambah akun'"
    class="w-full max-w-md"
    @update:visible="emit('update:visible', $event)"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

      <div class="flex flex-col gap-1.5">
        <label for="af-name" class="text-label text-secondary">Nama akun</label>
        <InputText id="af-name" v-model="form.name" placeholder="mis. BCA Utama" autofocus fluid :invalid="!!show(errors.name)" />
        <Message v-if="show(errors.name)" severity="error" size="small" variant="simple">{{ show(errors.name) }}</Message>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="af-type" class="text-label text-secondary">Jenis</label>
        <Select v-model="form.type" input-id="af-type" :options="ACCOUNT_TYPES" option-label="label" option-value="value" fluid :invalid="!!show(errors.type)">
          <template #option="{ option }">
            <span class="flex items-center gap-2">
              <component :is="option.icon" class="size-4 shrink-0" aria-hidden="true" />
              {{ option.label }}
            </span>
          </template>
        </Select>
      </div>

      <div v-if="showUsage" class="flex flex-col gap-3">
        <div class="flex flex-col gap-1.5">
          <label for="af-usage" class="text-label text-secondary">Dipakai untuk</label>
          <Select v-model="form.usageScope" input-id="af-usage" :options="usageOptions" option-label="label" option-value="value" fluid :invalid="!!serverErrors.usage_scope">
            <template #option="{ option }">
              <span class="flex min-w-0 flex-col">
                <span>{{ option.label }}</span>
                <span class="text-caption text-tertiary">{{ option.hint }}</span>
              </span>
            </template>
          </Select>
          <Message v-if="serverErrors.usage_scope" severity="error" size="small" variant="simple">{{ serverErrors.usage_scope }}</Message>
        </div>
        <div v-if="form.usageScope === 'business'" class="flex flex-col gap-1.5">
          <label for="af-business" class="text-label text-secondary">Bisnis</label>
          <BusinessSelect v-model="form.businessId" input-id="af-business" placeholder="Semua bisnis" show-clear :invalid="!!serverErrors.business_id" />
          <small class="text-caption text-tertiary">Kosongkan bila rekening ini dipakai bersama oleh semua bisnis.</small>
          <Message v-if="serverErrors.business_id" severity="error" size="small" variant="simple">{{ serverErrors.business_id }}</Message>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="af-opening" class="text-label text-secondary">{{ form.type === 'credit_card' ? 'Tagihan awal' : 'Saldo awal' }}</label>
          <InputNumber v-model="form.openingBalance" input-id="af-opening" locale="id-ID" prefix="Rp " :max-fraction-digits="0" input-class="num" fluid :invalid="!!show(errors.openingBalance)" />
          <small v-if="form.type === 'credit_card'" class="text-caption text-tertiary">Tulis negatif untuk tagihan, mis. −1.500.000.</small>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="af-date" class="text-label text-secondary">Per tanggal</label>
          <DatePicker v-model="form.openingDate" input-id="af-date" date-format="d M yy" fluid />
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="af-color" class="text-label text-secondary">Warna</span>
        <div role="group" aria-labelledby="af-color" class="grid grid-cols-6 gap-2">
          <Button
            v-for="option in colorOptions"
            :key="option.value"
            type="button"
            severity="secondary"
            outlined
            :aria-label="option.label"
            :aria-pressed="form.color === option.value"
            :class="['w-full justify-center px-0', form.color === option.value && 'border-ink bg-surface-muted']"
            @click="form.color = option.value"
          >
            <span
              class="flex size-5 items-center justify-center rounded-full transition-transform"
              :class="form.color === option.value && 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface'"
              :style="{ backgroundColor: option.value }"
            >
              <PhCheck v-if="form.color === option.value" class="size-3 text-on-ink" aria-hidden="true" />
            </span>
          </Button>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="af-notes" class="text-label text-secondary">Catatan (opsional)</label>
        <Textarea id="af-notes" v-model="form.notes" rows="2" auto-resize fluid />
      </div>

      <div class="mt-1 flex justify-end gap-2.5 border-t border-border pt-4">
        <Button label="Batal" severity="secondary" outlined :disabled="saving" @click="emit('update:visible', false)" />
        <Button type="submit" :label="isEdit ? 'Simpan' : 'Tambah akun'" :loading="saving" />
      </div>
    </form>
  </Dialog>
</template>
