<script setup lang="ts">
import { PhDownloadSimple } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import DatePicker from 'primevue/datepicker'
import SelectButton from 'primevue/selectbutton'
import { ref } from 'vue'

import SettingsShell from '@/components/layout/SettingsShell.vue'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { toApiDate } from '@/lib/dates'
import { saveBlob } from '@/lib/download'
import { backupService } from '@/services/backup.service'
import { transactionService } from '@/services/transaction.service'
import type { Scope } from '@/types/common'

usePageHeader('Pengaturan', 'Data')
const toast = useAppToast()

const range = ref<Array<Date | null> | null>(null)
const scope = ref<Scope | 'all'>('all')
const exporting = ref(false)
const scopeOptions = [
  { label: 'Semua', value: 'all' },
  { label: 'Personal', value: 'personal' },
  { label: 'Bisnis', value: 'business' },
]

async function download() {
  const [from, to] = range.value ?? []
  const fromStr = from ? toApiDate(from) : undefined
  const toStr = to ? toApiDate(to) : from ? toApiDate(from) : undefined
  exporting.value = true
  try {
    const blob = await transactionService.exportCsv({
      scope: scope.value === 'all' ? undefined : scope.value,
      from: fromStr,
      to: toStr,
      all_workspaces: true,
    })
    saveBlob(blob, 'serein-transaksi.csv')
    toast.success('CSV diunduh')
  } catch (err) {
    toast.error(err, 'Gagal mengekspor CSV')
  } finally {
    exporting.value = false
  }
}

const backingUp = ref(false)
async function downloadBackup() {
  backingUp.value = true
  try {
    saveBlob(await backupService.download(), `serein-backup-${toApiDate(new Date())}.json`)
    toast.success('Backup diunduh')
  } catch (err) {
    toast.error(err, 'Gagal membuat backup')
  } finally {
    backingUp.value = false
  }
}
</script>

<template>
  <SettingsShell>
    <Card>
      <template #title><h2 class="text-h2">Ekspor transaksi</h2></template>
      <template #content>
        <div class="flex flex-col gap-4">
          <p class="text-label text-secondary">Unduh transaksi sebagai CSV untuk dibuka di Excel atau Google Sheets. Nominal ditulis dalam rupiah utuh.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex min-w-0 flex-col gap-1">
              <label for="dx-range" class="text-label text-secondary">Rentang tanggal</label>
              <DatePicker v-model="range" input-id="dx-range" selection-mode="range" :manual-input="false" date-format="d M yy" show-button-bar placeholder="Semua tanggal" fluid />
            </div>
            <div class="flex min-w-0 flex-col gap-1">
              <span id="dx-scope" class="text-label text-secondary">Tipe</span>
              <SelectButton v-model="scope" :options="scopeOptions" option-label="label" option-value="value" :allow-empty="false" aria-labelledby="dx-scope" />
            </div>
          </div>
          <div class="flex justify-end">
            <Button label="Unduh CSV" :loading="exporting" @click="download">
              <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>
      </template>
    </Card>

    <Card>
      <template #title><h2 class="text-h2">Backup data</h2></template>
      <template #content>
        <div class="flex flex-col gap-4">
          <p class="text-label text-secondary">
            Satu berkas JSON berisi semua data kamu: akun, kategori, transaksi, jadwal, bisnis, kontak, katalog, project,
            quotation, invoice, langganan, catatan, dan to-do. Isi lampiran tidak ikut, hanya datanya. Simpan berkas ini di tempat aman.
          </p>
          <div class="flex justify-end">
            <Button label="Unduh backup JSON" :loading="backingUp" @click="downloadBackup">
              <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>
      </template>
    </Card>
  </SettingsShell>
</template>
