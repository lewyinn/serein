<script setup lang="ts">
import { PhCheck } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Panel from 'primevue/panel'
import Select from 'primevue/select'
import { computed, ref, watch } from 'vue'

import IssuerFields from '@/components/domain/invoice/IssuerFields.vue'
import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useSaveBusinessMutation } from '@/composables/business/useBusinessMutations'
import { entityColors } from '@/lib/chart'
import type { Business } from '@/types/business'
import type { IssuerProfile } from '@/types/invoice'

/** `business` null = tutup, 'new' = buat baru, objek = ubah. */
const props = defineProps<{ business: Business | 'new' | null }>()
const emit = defineEmits<{ close: []; saved: [business: Business] }>()

const saveMut = useSaveBusinessMutation()
const palette = entityColors()
const colorOptions = palette.map((c, i) => ({ value: c, label: `Warna ${i + 1}` }))

const accountsQuery = useAccountsQuery(false)
const accountOptions = computed(() => (accountsQuery.data.value ?? []).map((a) => ({ label: a.name, value: a.id })))

const CODE_RE = /^[A-Z0-9]{2,10}$/
const SEQ_RE = /\{SEQ:[1-9]\d*\}/

interface FormState {
  name: string
  code: string
  color: string
  numberFormat: string
  quotationFormat: string
  defaultAccountId: string | null
  issuer: IssuerProfile
}

function emptyIssuer(): IssuerProfile {
  return { business_name: '', address: '', email: '', phone: '', npwp: '', logo_attachment_id: null, bank_accounts: [] }
}

/** Inisial nama bisnis sebagai saran kode, mis. "Studio Rapi" → "SR". */
function suggestCode(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  const code = words.length > 1 ? words.map((w) => w[0]).join('') : (words[0] ?? '').slice(0, 3)
  return code.slice(0, 10)
}

function emptyForm(): FormState {
  return { name: '', code: '', color: palette[0] ?? '', numberFormat: '', quotationFormat: '', defaultAccountId: null, issuer: emptyIssuer() }
}

const form = ref<FormState>(emptyForm())
const codeTouched = ref(false)
const submitted = ref(false)
const editing = computed(() => (props.business && props.business !== 'new' ? props.business : null))

watch(
  () => props.business,
  (b) => {
    submitted.value = false
    if (!b) return
    if (b === 'new') {
      form.value = emptyForm()
      codeTouched.value = false
      return
    }
    form.value = {
      name: b.name,
      code: b.code,
      color: b.color || palette[0] || '',
      numberFormat: b.invoice_number_format ?? '',
      quotationFormat: b.quotation_number_format ?? '',
      defaultAccountId: b.default_account_id ?? null,
      issuer: { ...emptyIssuer(), ...b.issuer, bank_accounts: [...(b.issuer?.bank_accounts ?? [])] },
    }
    codeTouched.value = true
  },
  { immediate: true },
)

function onName(value: string | undefined) {
  form.value.name = value ?? ''
  if (!codeTouched.value) form.value.code = suggestCode(form.value.name)
}
function onCode(value: string | undefined) {
  codeTouched.value = true
  form.value.code = (value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
}

const errors = computed(() => {
  const v = form.value
  return {
    name: v.name.trim() && v.name.trim().length <= 120 ? null : 'Nama bisnis wajib diisi (maks 120 karakter)',
    code: CODE_RE.test(v.code) ? null : 'Kode 2–10 huruf/angka, mis. SR',
    numberFormat: v.numberFormat.trim().length <= 64 ? null : 'Maksimal 64 karakter',
    quotationFormat:
      v.quotationFormat.trim().length > 64
        ? 'Maksimal 64 karakter'
        : v.quotationFormat.trim() && !SEQ_RE.test(v.quotationFormat)
          ? 'Format harus memuat {SEQ:n}, mis. {SEQ:4}'
          : null,
  }
})
const show = (key: keyof typeof errors.value) => (submitted.value ? errors.value[key] : null)

async function submit() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean)) return
  const v = form.value
  const issuer = { ...v.issuer, business_name: v.issuer.business_name.trim() || v.name.trim() }
  const saved = await saveMut.mutateAsync({
    id: editing.value?.id,
    body: {
      name: v.name.trim(),
      code: v.code,
      color: v.color,
      invoice_number_format: v.numberFormat.trim(),
      quotation_number_format: v.quotationFormat.trim(),
      default_account_id: v.defaultAccountId,
      issuer,
      archived: editing.value ? !!editing.value.archived_at : false,
    },
  })
  emit('saved', saved)
  emit('close')
}
</script>

<template>
  <Dialog
    :visible="!!business"
    modal
    dismissable-mask
    :header="editing ? 'Ubah bisnis' : 'Bisnis baru'"
    class="w-full max-w-2xl"
    @update:visible="!$event && emit('close')"
  >
    <form class="flex flex-col gap-5 pt-1" novalidate @submit.prevent="submit">
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="flex flex-col gap-1.5 sm:col-span-2">
          <label for="biz-name" class="text-label text-secondary">Nama bisnis</label>
          <InputText id="biz-name" :model-value="form.name" maxlength="120" placeholder="mis. Studio Rapi" autofocus fluid :invalid="!!show('name')" @update:model-value="onName" />
          <Message v-if="show('name')" severity="error" size="small" variant="simple">{{ show('name') }}</Message>
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="biz-code" class="text-label text-secondary">Kode</label>
          <InputText id="biz-code" :model-value="form.code" maxlength="10" placeholder="SR" class="font-mono uppercase" fluid :invalid="!!show('code')" @update:model-value="onCode" />
          <Message v-if="show('code')" severity="error" size="small" variant="simple">{{ show('code') }}</Message>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <span id="biz-color" class="text-label text-secondary">Warna</span>
        <div role="group" aria-labelledby="biz-color" class="grid grid-cols-6 gap-2 sm:grid-cols-8">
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
        <label for="biz-format" class="text-label text-secondary">Format nomor invoice (opsional)</label>
        <InputText id="biz-format" v-model="form.numberFormat" maxlength="64" placeholder="{CODE}/{YYYY}/{MM}/{SEQ:4}" class="font-mono" fluid :invalid="!!show('numberFormat')" />
        <Message v-if="show('numberFormat')" severity="error" size="small" variant="simple">{{ show('numberFormat') }}</Message>
        <p class="text-caption text-tertiary">
          Kosongkan untuk memakai format di Pengaturan. Token: <span class="font-mono">{CODE}</span> kode bisnis,
          <span class="font-mono">{YYYY}</span>/<span class="font-mono">{YY}</span> tahun, <span class="font-mono">{MM}</span> bulan,
          <span class="font-mono">{SEQ:4}</span> nomor urut. Dengan <span class="font-mono">{CODE}</span>, nomor urut terpisah per bisnis.
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="biz-quo-format" class="text-label text-secondary">Format nomor quotation (opsional)</label>
          <InputText id="biz-quo-format" v-model="form.quotationFormat" maxlength="64" placeholder="QUO-{CODE}-{YYYY}-{SEQ:4}" class="font-mono" fluid :invalid="!!show('quotationFormat')" />
          <Message v-if="show('quotationFormat')" severity="error" size="small" variant="simple">{{ show('quotationFormat') }}</Message>
          <p class="text-caption text-tertiary">Kosongkan untuk memakai <span class="font-mono">QUO-{CODE}-{YYYY}-{SEQ:4}</span>.</p>
        </div>
        <div class="flex min-w-0 flex-col gap-1.5">
          <label for="biz-account" class="text-label text-secondary">Akun penerima default (opsional)</label>
          <Select
            v-model="form.defaultAccountId"
            input-id="biz-account"
            :options="accountOptions"
            option-label="label"
            option-value="value"
            :loading="accountsQuery.isLoading.value"
            placeholder="Tanpa akun default"
            show-clear
            filter
            fluid
          />
          <p class="text-caption text-tertiary">Dipilih otomatis saat mencatat pembayaran invoice bisnis ini.</p>
        </div>
      </div>

      <Panel header="Profil penerbit invoice" toggleable :collapsed="!editing">
        <IssuerFields v-model="form.issuer" />
        <p class="mt-3 text-caption text-tertiary">Nama kosong otomatis memakai nama bisnis. Profil ini mengisi bagian "Dari" saat membuat invoice.</p>
      </Panel>
    </form>
    <template #footer>
      <Button label="Batal" severity="secondary" outlined @click="emit('close')" />
      <Button :label="editing ? 'Simpan perubahan' : 'Buat bisnis'" :loading="saveMut.isPending.value" @click="submit" />
    </template>
  </Dialog>
</template>
