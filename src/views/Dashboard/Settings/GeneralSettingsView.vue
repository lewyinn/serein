<script setup lang="ts">
import { format } from 'date-fns'
import { id } from 'date-fns/locale'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Message from 'primevue/message'
import Select from 'primevue/select'
import SelectButton from 'primevue/selectbutton'
import { computed, ref, watch } from 'vue'

import SettingsShell from '@/components/layout/SettingsShell.vue'
import { useAppToast } from '@/composables/common/useAppToast'
import { useColorScheme } from '@/composables/common/useColorScheme'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { useUpdateSettingsMutation } from '@/composables/settings/useSettingsMutations'
import { useSettingsQuery } from '@/composables/settings/useSettingsQueries'
import type { ColorSchemePreference } from '@/lib/color-scheme'
import { DATE_FORMAT_OPTIONS } from '@/lib/dates'

const toast = useAppToast()

// Tema disimpan di perangkat ini (localStorage), jadi berlaku langsung tanpa tombol Simpan.
const colorScheme = useColorScheme()
const themeOptions: Array<{ label: string; value: ColorSchemePreference }> = [
  { label: 'Ikuti perangkat', value: 'system' },
  { label: 'Terang', value: 'light' },
  { label: 'Gelap', value: 'dark' },
]
usePageHeader('Pengaturan', 'Umum')

const settingsQuery = useSettingsQuery()
const updateMut = useUpdateSettingsMutation()
const formError = ref<string | null>(null)

const timezones = [
  { label: 'WIB · Asia/Jakarta', value: 'Asia/Jakarta' },
  { label: 'WITA · Asia/Makassar', value: 'Asia/Makassar' },
  { label: 'WIT · Asia/Jayapura', value: 'Asia/Jayapura' },
]
const sample = new Date(2026, 10, 23)
const dateOptions = DATE_FORMAT_OPTIONS.map((o) => ({ label: format(sample, o.pattern, { locale: id }), value: o.value }))

const generalForm = ref({ timezone: 'Asia/Jakarta', dateFormat: 'DD MMM YYYY' })
const generalInitial = ref(JSON.stringify(generalForm.value))
const generalSubmitted = ref(false)
const generalDirty = computed(() => JSON.stringify(generalForm.value) !== generalInitial.value)
const generalErrors = computed(() => ({ timezone: generalForm.value.timezone ? undefined : 'Pilih zona waktu' }))

watch(
  () => settingsQuery.data.value,
  (s) => {
    if (!s) return
    generalForm.value = {
      timezone: s.general.timezone || 'Asia/Jakarta',
      dateFormat: s.general.date_format || 'DD MMM YYYY',
    }
    generalInitial.value = JSON.stringify(generalForm.value)
  },
  { immediate: true },
)

async function saveGeneral() {
  generalSubmitted.value = true
  if (generalErrors.value.timezone) return
  formError.value = null
  try {
    await updateMut.mutateAsync({
      general: {
        timezone: generalForm.value.timezone,
        date_format: generalForm.value.dateFormat,
      },
    })
    generalInitial.value = JSON.stringify(generalForm.value)
    generalSubmitted.value = false
    toast.success('Pengaturan umum disimpan')
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan umum'
  }
}
</script>

<template>
  <SettingsShell>
    <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>

    <Card>
      <template #title><h2 class="text-h2">Tampilan</h2></template>
      <template #subtitle>Pilihan ini disimpan di perangkat ini dan langsung berlaku.</template>
      <template #content>
        <div class="flex flex-col gap-1">
          <span id="st-theme-label" class="text-label text-secondary">Tema</span>
          <SelectButton
            :model-value="colorScheme.preference.value"
            :options="themeOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            aria-labelledby="st-theme-label"
            @update:model-value="colorScheme.setPreference($event)"
          />
        </div>
      </template>
    </Card>

    <Card>
      <template #title><h2 class="text-h2">Umum</h2></template>
      <template #content>
        <form class="flex flex-col gap-4" novalidate @submit.prevent="saveGeneral">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex min-w-0 flex-col gap-1">
              <label for="st-tz" class="text-label text-secondary">Zona waktu</label>
              <Select v-model="generalForm.timezone" input-id="st-tz" :options="timezones" option-label="label" option-value="value" fluid :invalid="generalSubmitted && !!generalErrors.timezone" />
              <small class="text-caption text-tertiary">Dipakai untuk tanggal transaksi, jadwal, dan jatuh tempo.</small>
            </div>
            <div class="flex min-w-0 flex-col gap-1">
              <label for="st-df" class="text-label text-secondary">Format tanggal</label>
              <Select v-model="generalForm.dateFormat" input-id="st-df" :options="dateOptions" option-label="label" option-value="value" fluid />
              <small class="text-caption text-tertiary">Contoh di atas: 23 November 2026.</small>
            </div>
          </div>
          <div class="flex justify-end">
            <Button type="submit" label="Simpan" :loading="updateMut.isPending.value" :disabled="!generalDirty" />
          </div>
        </form>
      </template>
    </Card>

  </SettingsShell>
</template>
