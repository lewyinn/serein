<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import RadioButton from 'primevue/radiobutton'
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import SettingsShell from '@/components/layout/SettingsShell.vue'
import { accountKeys } from '@/composables/account/useAccountQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useUpdateSettingsMutation } from '@/composables/settings/useSettingsMutations'
import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'
import type { AccountAllocationMode } from '@/types/settings'

usePageHeader('Pengaturan', 'Keuangan')

const qc = useQueryClient()
const toast = useAppToast()
const settingsQuery = useSettingsQuery()
const updateMut = useUpdateSettingsMutation()
const formError = ref<string | null>(null)

const financeForm = ref<{ safeThreshold: number | null; overdueDays: number | null }>({ safeThreshold: 1000000, overdueDays: 7 })
const financeInitial = ref(JSON.stringify(financeForm.value))
const financeSubmitted = ref(false)
const financeDirty = computed(() => JSON.stringify(financeForm.value) !== financeInitial.value)
const financeErrors = computed(() => ({
  safeThreshold: financeForm.value.safeThreshold !== null && financeForm.value.safeThreshold >= 0 ? undefined : 'Isi nominal ≥ 0',
  overdueDays: financeForm.value.overdueDays !== null && financeForm.value.overdueDays >= 1 && financeForm.value.overdueDays <= 365 ? undefined : 'Isi 1–365 hari',
}))

const mode = ref<AccountAllocationMode>('unified')
const savedMode = ref<AccountAllocationMode>('unified')
const modeError = ref<string | null>(null)
const modeSaving = ref(false)

const modeOptions: Array<{ value: AccountAllocationMode; label: string; description: string }> = [
  {
    value: 'unified',
    label: 'Gabung semua rekening',
    description: 'Semua akun bisa dipakai untuk keuangan pribadi dan bisnis mana pun. Cocok kalau satu rekening dipakai untuk semuanya.',
  },
  {
    value: 'separated',
    label: 'Pisah rekening pribadi & bisnis',
    description:
      'Tiap akun diberi tanda: semua workspace, khusus pribadi, atau khusus bisnis. Form transaksi hanya menampilkan akun milik workspace yang sedang dibuka.',
  },
]

watch(
  () => settingsQuery.data.value,
  (s) => {
    if (!s) return
    financeForm.value = {
      safeThreshold: s.finance.safe_threshold ?? 1000000,
      overdueDays: s.finance.overdue_assumption_days ?? 7,
    }
    financeInitial.value = JSON.stringify(financeForm.value)
    savedMode.value = s.finance.account_allocation_mode ?? 'unified'
    mode.value = savedMode.value
  },
  { immediate: true },
)

function pickMode(next: AccountAllocationMode) {
  modeError.value = null
  mode.value = next
}

async function saveMode() {
  modeError.value = null
  modeSaving.value = true
  try {
    await updateMut.mutateAsync({ finance: { account_allocation_mode: mode.value } })
    savedMode.value = mode.value
    await qc.invalidateQueries({ queryKey: accountKeys.all })
    toast.success(mode.value === 'separated' ? 'Rekening sekarang dipisah per workspace' : 'Semua rekening kembali digabung')
  } catch (err) {
    modeError.value = err instanceof Error ? err.message : 'Gagal menyimpan mode rekening'
  } finally {
    modeSaving.value = false
  }
}

async function saveFinance() {
  financeSubmitted.value = true
  if (financeErrors.value.safeThreshold || financeErrors.value.overdueDays) return
  formError.value = null
  try {
    await updateMut.mutateAsync({
      finance: {
        safe_threshold: Math.trunc(financeForm.value.safeThreshold ?? 0),
        overdue_assumption_days: Math.trunc(financeForm.value.overdueDays ?? 7),
      },
    })
    financeInitial.value = JSON.stringify(financeForm.value)
    financeSubmitted.value = false
    toast.success('Pengaturan keuangan disimpan')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan keuangan'
  }
}
</script>

<template>
  <SettingsShell>
    <Card>
      <template #title><h2 class="text-h2">Mode rekening</h2></template>
      <template #subtitle>Tentukan apakah akun dipakai bersama atau dipisah antara keuangan pribadi dan bisnis.</template>
      <template #content>
        <div class="flex flex-col gap-4">
          <Message v-if="modeError" severity="error" size="small">{{ modeError }}</Message>

          <div role="radiogroup" aria-label="Mode rekening" class="flex flex-col gap-3">
            <label
              v-for="opt in modeOptions"
              :key="opt.value"
              :for="`mode-${opt.value}`"
              :class="[
                'flex cursor-pointer items-start gap-3 rounded-card border p-4 transition-colors',
                mode === opt.value ? 'border-accent bg-surface-muted' : 'border-border hover:border-border-strong',
              ]"
            >
              <RadioButton
                :model-value="mode"
                :input-id="`mode-${opt.value}`"
                name="account-allocation-mode"
                :value="opt.value"
                class="mt-0.5"
                @update:model-value="pickMode($event as AccountAllocationMode)"
              />
              <span class="flex min-w-0 flex-col gap-1">
                <span class="font-semibold text-ink">{{ opt.label }}</span>
                <span class="text-label text-secondary">{{ opt.description }}</span>
              </span>
            </label>
          </div>

          <div v-if="mode === 'separated'" class="flex flex-col gap-1 text-caption text-tertiary">
            <p>
              Setelah disimpan, atur pemakaian tiap akun lewat tombol Ubah di halaman
              <RouterLink to="/dashboard/accounts" class="rounded-control text-secondary underline hover:text-ink">Akun</RouterLink>.
              Akun lama tetap dipakai di semua workspace sampai kamu mengubahnya.
            </p>
            <p>Transfer dari rekening pribadi ke rekening bisnis (atau sebaliknya) perlu ditandai sebagai suntik modal atau tarik prive.</p>
          </div>

          <div class="flex justify-end">
            <Button label="Simpan mode" :loading="modeSaving" :disabled="mode === savedMode" @click="saveMode" />
          </div>
        </div>
      </template>
    </Card>

    <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

    <Card>
      <template #title><h2 class="text-h2">Proyeksi & peringatan</h2></template>
      <template #content>
        <form class="flex flex-col gap-4" novalidate @submit.prevent="saveFinance">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex min-w-0 flex-col gap-1">
              <label for="st-safe" class="text-label text-secondary">Batas aman saldo</label>
              <InputNumber v-model="financeForm.safeThreshold" input-id="st-safe" locale="id-ID" prefix="Rp " :min="0" :max-fraction-digits="0" input-class="num" fluid :invalid="financeSubmitted && !!financeErrors.safeThreshold" />
              <small class="text-caption text-tertiary">Proyeksi arus kas memberi peringatan bila saldo diperkirakan turun di bawah angka ini.</small>
              <Message v-if="financeSubmitted && financeErrors.safeThreshold" severity="error" size="small" variant="simple">{{ financeErrors.safeThreshold }}</Message>
            </div>
            <div class="flex min-w-0 flex-col gap-1">
              <label for="st-overdue" class="text-label text-secondary">Asumsi keterlambatan invoice</label>
              <InputNumber v-model="financeForm.overdueDays" input-id="st-overdue" :min="1" :max="365" suffix=" hari" fluid :invalid="financeSubmitted && !!financeErrors.overdueDays" />
              <small class="text-caption text-tertiary">Invoice yang lewat jatuh tempo dianggap cair sekian hari kemudian di proyeksi.</small>
              <Message v-if="financeSubmitted && financeErrors.overdueDays" severity="error" size="small" variant="simple">{{ financeErrors.overdueDays }}</Message>
            </div>
          </div>
          <div class="flex justify-end">
            <Button type="submit" label="Simpan" :loading="updateMut.isPending.value && !modeSaving" :disabled="!financeDirty" />
          </div>
        </form>
      </template>
    </Card>
  </SettingsShell>
</template>
