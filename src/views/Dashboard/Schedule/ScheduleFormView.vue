<script setup lang="ts">
import { PhArrowLeft, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import SelectButton from 'primevue/selectbutton'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import OccurrencePreview from '@/components/domain/schedule/OccurrencePreview.vue'
import RRuleBuilder from '@/components/domain/schedule/RRuleBuilder.vue'
import ScheduleHistory from '@/components/domain/schedule/ScheduleHistory.vue'
import TransactionFields from '@/components/domain/transaction/TransactionFields.vue'
import { mergeFieldErrors, transactionFieldErrors } from '@/composables/transaction/transaction-form'
import { useAccountsQuery } from '@/composables/account/useAccountQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import {
  useCreateScheduleMutation,
  useDeleteScheduleMutation,
  useUpdateScheduleMutation,
} from '@/composables/schedule/useScheduleMutations'
import { useScheduleQuery } from '@/composables/schedule/useScheduleQueries'
import { parseApiDate, toApiDate } from '@/lib/dates'
import { defaultRRuleState, fromRRule, needsLastDayFallback, type RRuleState, toRRule } from '@/lib/rrule'
import type { Scope } from '@/types/common'
import type { OccurrencePreviewQuery, Schedule, ScheduleFormValues } from '@/types/schedule'

function emptyScheduleForm(defaults: { accountId?: string | null; scope?: Scope; businessId?: string | null } = {}): ScheduleFormValues {
  return {
    name: '',
    kind: 'expense',
    amount: null,
    transferFee: null,
    accountId: defaults.accountId ?? null,
    toAccountId: null,
    categoryId: null,
    scope: defaults.scope ?? 'personal',
    businessId: defaults.businessId ?? null,
    description: '',
    startsOn: new Date(),
    endType: 'never',
    endsOn: null,
    maxCount: null,
    lastDayFallback: true,
    mode: 'confirm',
    contactId: null,
    transferPurpose: 'normal',
  }
}

function fromSchedule(s: Schedule): ScheduleFormValues {
  return {
    name: s.name,
    kind: s.kind,
    amount: s.amount,
    transferFee: s.transfer_fee > 0 ? s.transfer_fee : null,
    accountId: s.account_id,
    toAccountId: s.to_account_id ?? null,
    categoryId: s.category_id ?? null,
    scope: s.scope ?? 'personal',
    businessId: s.business_id ?? null,
    description: s.description ?? '',
    startsOn: parseApiDate(s.starts_on),
    endType: s.ends_on ? 'until' : s.max_count ? 'count' : 'never',
    endsOn: parseApiDate(s.ends_on),
    maxCount: s.max_count ?? null,
    lastDayFallback: s.last_day_fallback,
    mode: s.mode,
    contactId: s.contact_id ?? null,
    transferPurpose: s.transfer_purpose ?? 'normal',
  }
}

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const ask = useAppConfirm()
const toast = useAppToast()
const ws = useWorkspace()

const isBusinessMode = computed(() => route.path.startsWith('/dashboard/business'))
const listPath = computed(() => (isBusinessMode.value ? '/dashboard/business/schedules' : '/dashboard/schedules'))
const id = computed(() =>
  route.name === 'schedule-edit' || route.name === 'business-schedule-edit' ? String(route.params.id) : null,
)
const isNew = computed(() => !id.value)

const accountsQuery = useAccountsQuery(false)
const scheduleQuery = useScheduleQuery(id)
const createMut = useCreateScheduleMutation()
const updateMut = useUpdateScheduleMutation()
const deleteMut = useDeleteScheduleMutation()

const schedule = computed(() => scheduleQuery.data.value ?? null)
const defaultAccountId = computed(() => accountsQuery.data.value?.[0]?.id ?? null)

usePageHeader(
  () => (isNew.value ? (isBusinessMode.value ? 'Jadwal Bisnis Baru' : 'Jadwal Pribadi Baru') : (schedule.value?.name ?? 'Jadwal')),
  () => schedule.value?.rule_text ?? '',
)

const form = ref<ScheduleFormValues>(emptyScheduleForm())
const submitted = ref(false)
const errors = computed<Record<string, string | undefined>>(() => {
  const v = form.value
  return {
    name: v.name?.trim() && v.name.trim().length <= 80 ? undefined : 'Nama jadwal wajib diisi (maks 80 karakter)',
    amount: v.amount !== null && v.amount > 0 ? undefined : 'Nominal harus lebih dari 0',
    transferFee: v.kind !== 'transfer' || v.transferFee === null || v.transferFee >= 0 ? undefined : 'Biaya admin tidak boleh negatif',
    accountId: v.accountId ? undefined : 'Pilih akun',
    toAccountId: v.kind !== 'transfer' || (!!v.toAccountId && v.toAccountId !== v.accountId) ? undefined : v.toAccountId ? 'Akun tujuan harus berbeda' : 'Pilih akun tujuan',
    categoryId: v.kind === 'transfer' || !!v.categoryId ? undefined : 'Pilih kategori',
    startsOn: v.startsOn ? undefined : 'Pilih tanggal mulai',
    endsOn: v.endType !== 'until' || (!!v.endsOn && (!v.startsOn || v.endsOn >= v.startsOn)) ? undefined : 'Tanggal akhir harus setelah tanggal mulai',
    maxCount: v.endType !== 'count' || (!!v.maxCount && v.maxCount >= 1) ? undefined : 'Isi jumlah kejadian (minimal 1)',
    businessId: v.kind === 'transfer' || v.scope !== 'business' || v.businessId ? undefined : 'Pilih bisnis',
  }
})
const serverErrors = ref<Record<string, string>>({})
const shownErrors = computed(() => mergeFieldErrors(errors.value, serverErrors.value))
watch(form, () => (serverErrors.value = {}), { deep: true })
const show = (msg: string | undefined) => (submitted.value ? msg : undefined)

const rule = ref<RRuleState>(defaultRRuleState())
const unsupportedRule = ref(false)
const rrule = computed(() => toRRule(rule.value))

function loadFrom() {
  const s = schedule.value
  if (!s) return
  form.value = fromSchedule(s)
  submitted.value = false
  const parsed = fromRRule(s.rrule)
  unsupportedRule.value = !parsed
  rule.value = parsed ?? defaultRRuleState()
}
watch(schedule, (s, prev) => {
  if (s && s.id !== prev?.id) loadFrom()
}, { immediate: true })
watch(
  [isNew, defaultAccountId, isBusinessMode],
  ([fresh, accId, bizMode]) => {
    if (!fresh) return
    if (!form.value.name) {
      form.value = emptyScheduleForm({
        accountId: accId,
        scope: bizMode ? 'business' : 'personal',
        businessId: bizMode ? ws.defaultBusinessId.value : null,
      })
      submitted.value = false
      rule.value = defaultRRuleState()
      unsupportedRule.value = false
      formError.value = null
    }
  },
  { immediate: true },
)

const endTypeOptions = [
  { label: 'Tanpa akhir', value: 'never' },
  { label: 'Sampai tanggal', value: 'until' },
  { label: 'Sejumlah kali', value: 'count' },
]
const modeOptions = [
  { label: 'Konfirmasi dulu', value: 'confirm' },
  { label: 'Otomatis', value: 'auto' },
]

const previewQuery = computed<OccurrencePreviewQuery | null>(() => {
  const v = form.value
  if (!rrule.value || !v.startsOn) return null
  if (v.endType === 'until' && !v.endsOn) return null
  if (v.endType === 'count' && !v.maxCount) return null
  return {
    rrule: rrule.value,
    starts_on: toApiDate(v.startsOn),
    ends_on: v.endType === 'until' && v.endsOn ? toApiDate(v.endsOn) : undefined,
    max_count: v.endType === 'count' && v.maxCount ? v.maxCount : undefined,
    last_day_fallback: v.lastDayFallback,
  }
})

const formError = ref<string | null>(null)
const saving = computed(() => createMut.isPending.value || updateMut.isPending.value)

async function save() {
  submitted.value = true
  formError.value = null
  if (Object.values(errors.value).some(Boolean)) return
  if (!rrule.value) {
    formError.value = 'Pilih minimal satu hari untuk pola mingguan.'
    return
  }

  const v = form.value
  const isTransfer = v.kind === 'transfer'
  const endsOn = v.endType === 'until' && v.endsOn ? toApiDate(v.endsOn) : undefined
  const maxCount = v.endType === 'count' && v.maxCount ? Math.trunc(v.maxCount) : undefined

  try {
    if (isNew.value) {
      await createMut.mutateAsync({
        name: v.name.trim(),
        kind: v.kind,
        scope: isTransfer ? undefined : v.scope,
        account_id: v.accountId!,
        to_account_id: isTransfer ? v.toAccountId ?? undefined : undefined,
        category_id: isTransfer ? undefined : v.categoryId ?? undefined,
        amount: Math.trunc(v.amount ?? 0),
        transfer_fee: isTransfer ? Math.trunc(v.transferFee ?? 0) : 0,
        description: v.description.trim(),
        business_id: !isTransfer && v.scope === 'business' ? v.businessId : undefined,
        rrule: rrule.value,
        starts_on: toApiDate(v.startsOn!),
        ends_on: endsOn,
        max_count: maxCount,
        last_day_fallback: v.lastDayFallback,
        mode: v.mode,
        contact_id: !isTransfer && v.scope === 'business' ? v.contactId ?? undefined : undefined,
        transfer_purpose: isTransfer ? v.transferPurpose ?? 'normal' : undefined,
      })
    } else if (schedule.value) {
      await updateMut.mutateAsync({
        id: schedule.value.id,
        body: {
          name: v.name.trim(),
          kind: v.kind,
          scope: isTransfer ? undefined : v.scope,
          account_id: v.accountId ?? undefined,
          to_account_id: isTransfer ? v.toAccountId ?? undefined : '',
          category_id: isTransfer ? '' : v.categoryId ?? undefined,
          amount: Math.trunc(v.amount ?? 0),
          transfer_fee: isTransfer ? Math.trunc(v.transferFee ?? 0) : 0,
          description: v.description.trim(),
          business_id: !isTransfer && v.scope === 'business' ? v.businessId : undefined,
          rrule: rrule.value,
          starts_on: toApiDate(v.startsOn!),
          ends_on: endsOn,
          clear_ends_on: v.endType !== 'until' && !!schedule.value.ends_on ? true : undefined,
          max_count: maxCount,
          clear_max_count: v.endType !== 'count' && !!schedule.value.max_count ? true : undefined,
          last_day_fallback: v.lastDayFallback,
          mode: v.mode,
          contact_id: !isTransfer && v.scope === 'business' ? v.contactId ?? '' : '',
          transfer_purpose: isTransfer ? v.transferPurpose ?? 'normal' : undefined,
        },
      })
      toast.success('Jadwal diperbarui', v.name.trim())
    }
    void router.push(listPath.value)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan jadwal'
    serverErrors.value = transactionFieldErrors(err)
  }
}

async function onDelete() {
  if (!schedule.value) return
  const ok = await ask({
    header: `Hapus jadwal ${schedule.value.name}?`,
    message: 'Kejadian berikutnya tidak akan dibuat lagi. Transaksi yang sudah tercatat tetap ada.',
    acceptLabel: 'Hapus jadwal',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(schedule.value.id)
  await router.push(listPath.value)
}

const canWrite = computed(() => can('finance.write'))
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <Button as="router-link" :to="listPath" :label="isBusinessMode ? 'Semua jadwal bisnis' : 'Semua jadwal pribadi'" text severity="secondary">
        <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
      </Button>
      <Button v-if="!isNew && canWrite && schedule" label="Hapus" severity="danger" text :loading="deleteMut.isPending.value" @click="onDelete">
        <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <form class="grid items-start gap-4 lg:grid-cols-3" novalidate @submit.prevent="save">
      <div class="flex min-w-0 flex-col gap-4 lg:col-span-2">
        <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

        <Card>
          <template #title><h2 class="text-h2">Transaksi yang diulang</h2></template>
          <template #content>
            <fieldset :disabled="!canWrite" class="flex flex-col gap-4">
              <div class="flex flex-col gap-1">
                <label for="sf-name" class="text-label text-secondary">Nama jadwal</label>
                <InputText id="sf-name" v-model="form.name" placeholder="mis. Gaji bulanan" fluid :invalid="!!show(errors.name)" />
                <Message v-if="show(errors.name)" severity="error" size="small" variant="simple">{{ show(errors.name) }}</Message>
              </div>
              <TransactionFields v-model="form" id-prefix="sf" :show-date="false" :show-project="false" :errors="shownErrors" :show-errors="submitted" />
            </fieldset>
          </template>
        </Card>

        <Card>
          <template #title><h2 class="text-h2">Pola berulang</h2></template>
          <template #content>
            <fieldset :disabled="!canWrite" class="flex flex-col gap-4">
              <Message v-if="unsupportedRule" severity="warn" size="small">
                Pola tersimpan ({{ schedule?.rule_text }}) tidak bisa ditampilkan di builder. Menyimpan akan menggantinya dengan pola di bawah.
              </Message>
              <RRuleBuilder v-model="rule" />
              <div v-if="needsLastDayFallback(rule)" class="flex items-center gap-2">
                <Checkbox v-model="form.lastDayFallback" input-id="sf-fallback" binary />
                <label for="sf-fallback" class="text-label">Pakai hari terakhir bila bulan tidak punya tanggal ini</label>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="flex min-w-0 flex-col gap-1">
                  <label for="sf-start" class="text-label text-secondary">Mulai</label>
                  <DatePicker v-model="form.startsOn" input-id="sf-start" date-format="d M yy" show-icon icon-display="input" fluid :invalid="!!show(errors.startsOn)" />
                  <Message v-if="show(errors.startsOn)" severity="error" size="small" variant="simple">{{ show(errors.startsOn) }}</Message>
                </div>
                <div class="flex min-w-0 flex-col gap-1">
                  <span id="sf-end" class="text-label text-secondary">Berakhir</span>
                  <SelectButton v-model="form.endType" :options="endTypeOptions" option-label="label" option-value="value" :allow-empty="false" aria-labelledby="sf-end" size="small" class="flex-wrap" />
                </div>
              </div>
              <div v-if="form.endType === 'until'" class="flex flex-col gap-1 sm:w-1/2">
                <label for="sf-until" class="text-label text-secondary">Sampai tanggal</label>
                <DatePicker v-model="form.endsOn" input-id="sf-until" date-format="d M yy" :min-date="form.startsOn ?? undefined" show-icon icon-display="input" fluid :invalid="!!show(errors.endsOn)" />
                <Message v-if="show(errors.endsOn)" severity="error" size="small" variant="simple">{{ show(errors.endsOn) }}</Message>
              </div>
              <div v-if="form.endType === 'count'" class="flex flex-col gap-1 sm:w-1/2">
                <label for="sf-count" class="text-label text-secondary">Jumlah kejadian</label>
                <InputNumber v-model="form.maxCount" input-id="sf-count" :min="1" :max="999" suffix=" kali" fluid :invalid="!!show(errors.maxCount)" />
                <Message v-if="show(errors.maxCount)" severity="error" size="small" variant="simple">{{ show(errors.maxCount) }}</Message>
              </div>

              <div class="flex flex-col gap-1">
                <span id="sf-mode" class="text-label text-secondary">Saat jatuh tempo</span>
                <SelectButton v-model="form.mode" :options="modeOptions" option-label="label" option-value="value" :allow-empty="false" aria-labelledby="sf-mode" />
                <small class="text-caption text-tertiary">
                  {{ form.mode === 'auto' ? 'Transaksi langsung tercatat dan memengaruhi saldo.' : 'Transaksi masuk ke "Menunggu konfirmasi"; nominal bisa disesuaikan dulu.' }}
                </small>
              </div>
            </fieldset>
          </template>
        </Card>

        <div v-if="canWrite" class="flex justify-end gap-2">
          <Button label="Batal" severity="secondary" outlined :disabled="saving" @click="router.push(listPath)" />
          <Button type="submit" :label="isNew ? 'Buat jadwal' : 'Simpan perubahan'" :loading="saving" />
        </div>
      </div>

      <div class="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
        <OccurrencePreview :query="previewQuery" />
        <p v-if="!isNew && schedule" class="text-caption text-tertiary">
          Perubahan berlaku untuk kejadian mendatang. {{ schedule.generated_count }} transaksi sudah dibuat dari jadwal ini.
        </p>
      </div>
    </form>

    <ScheduleHistory v-if="!isNew && schedule" :schedule-id="schedule.id" />
  </div>
</template>
