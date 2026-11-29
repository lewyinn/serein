<script setup lang="ts">
import { PhDownloadSimple } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import DatePicker from 'primevue/datepicker'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'

import SettingsShell from '@/components/layout/SettingsShell.vue'
import { useAuditLogsQuery } from '@/composables/audit/useAuditQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { saveBlob } from '@/lib/download'
import { auditService } from '@/services/audit.service'
import { formatDateTime, toApiDate } from '@/lib/dates'
import type { AuditLogFilters } from '@/types/audit'

usePageHeader('Audit log', 'Riwayat aksi penting di Serein')

const entityOptions = [
  { label: 'Akun pengguna', value: 'user' },
  { label: 'Sesi login', value: 'session' },
  { label: 'Akun keuangan', value: 'account' },
  { label: 'Kategori', value: 'category' },
  { label: 'Transaksi', value: 'transaction' },
  { label: 'Lampiran', value: 'attachment' },
  { label: 'Jadwal', value: 'schedule' },
  { label: 'Invoice', value: 'invoice' },
  { label: 'Project', value: 'project' },
  { label: 'Pengaturan', value: 'settings' },
]

const LIMIT = 50
const page = ref(1)
const entity = ref<string | null>(null)
const actionInput = ref('')
const action = refDebounced(actionInput, 200)
const range = ref<Array<Date | null> | null>(null)
watch([entity, action, range], () => (page.value = 1))

const filters = computed<AuditLogFilters>(() => {
  const [from, to] = range.value ?? []
  return {
    entity: entity.value ?? undefined,
    action: action.value.trim() || undefined,
    from: from ? toApiDate(from) : undefined,
    to: to ? toApiDate(to) : undefined,
    page: page.value,
    limit: LIMIT,
  }
})

const auditQuery = useAuditLogsQuery(filters)
const toast = useAppToast()
const exporting = ref(false)

async function exportCsv() {
  const { page: _page, limit: _limit, ...rest } = filters.value
  exporting.value = true
  try {
    saveBlob(await auditService.exportCsv(rest), 'serein-audit-log.csv')
    toast.success('Audit log diunduh')
  } catch (err) {
    toast.error(err, 'Gagal mengekspor audit log')
  } finally {
    exporting.value = false
  }
}
const rows = computed(() => auditQuery.data.value?.data ?? [])
const totalRecords = computed(() => auditQuery.data.value?.pagination.total_rows ?? 0)

const expanded = ref<Record<string, boolean>>({})
const diffText = (diff: unknown) => JSON.stringify(diff, null, 2)
function onPage(e: DataTablePageEvent) {
  page.value = e.page + 1
}
</script>

<template>
  <SettingsShell>
    <div class="flex flex-wrap items-center gap-3">
      <Select v-model="entity" :options="entityOptions" option-label="label" option-value="value" placeholder="Semua entitas" show-clear aria-label="Filter entitas" class="w-48" />
      <InputText v-model="actionInput" placeholder="Aksi, mis. user.login" aria-label="Filter aksi" class="min-w-0 flex-1 basis-48 font-mono" />
      <DatePicker v-model="range" selection-mode="range" :manual-input="false" date-format="d M yy" placeholder="Rentang tanggal" show-button-bar aria-label="Rentang tanggal" class="w-56" />
      <Button label="Ekspor CSV" severity="secondary" outlined :loading="exporting" @click="exportCsv">
        <template #icon><PhDownloadSimple class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <div class="min-w-0 overflow-x-auto">
      <DataTable
        v-model:expanded-rows="expanded"
        :value="rows"
        data-key="id"
        lazy
        paginator
        :loading="auditQuery.isLoading.value"
        :rows="LIMIT"
        :first="(page - 1) * LIMIT"
        :total-records="totalRecords"
        size="small"
        paginator-template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
        current-page-report-template="{first}–{last} dari {totalRecords}"
        @page="onPage"
      >
        <template #empty><p class="py-6 text-center text-label text-tertiary">Tidak ada catatan untuk filter ini.</p></template>
        <Column expander header-class="w-10" />
        <Column header="Waktu">
          <template #body="{ data: l }"><span class="whitespace-nowrap text-label">{{ formatDateTime(l.created_at) }}</span></template>
        </Column>
        <Column header="Aksi">
          <template #body="{ data: l }"><span class="font-mono text-label">{{ l.action }}</span></template>
        </Column>
        <Column header="Entitas">
          <template #body="{ data: l }">
            <span class="flex items-center gap-2">
              <Tag severity="secondary" :value="l.entity" />
              <span v-if="l.entity_id" class="num truncate font-mono text-caption text-tertiary" :title="l.entity_id">{{ l.entity_id.slice(0, 8) }}</span>
            </span>
          </template>
        </Column>
        <Column header="IP">
          <template #body="{ data: l }"><span class="num font-mono text-caption text-secondary">{{ l.ip || '—' }}</span></template>
        </Column>
        <template #expansion="{ data: l }">
          <pre v-if="l.diff" class="max-h-80 overflow-auto rounded-control bg-surface-sunken p-3 font-mono text-caption text-secondary">{{ diffText(l.diff) }}</pre>
          <p v-else class="text-caption text-tertiary">Tidak ada detail perubahan.</p>
        </template>
      </DataTable>
    </div>
  </SettingsShell>
</template>
