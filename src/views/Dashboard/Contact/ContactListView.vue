<script setup lang="ts">
import { PhHandCoins, PhMagnifyingGlass, PhPlus, PhTrendDown, PhTrendUp, PhUsers } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Skeleton from 'primevue/skeleton'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ContactDrawer from '@/components/domain/contact/ContactDrawer.vue'
import ContactFormDialog from '@/components/domain/contact/ContactFormDialog.vue'
import { CONTACT_KIND } from '@/components/domain/contact/contact-kind'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import StatCard from '@/components/shared/StatCard.vue'
import { useDeleteContactMutation, useSaveContactMutation } from '@/composables/bizops/useBizOpsMutations'
import { useContactsQuery } from '@/composables/bizops/useBizOpsQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { formatRupiah } from '@/lib/money'
import type { Contact, ContactInput } from '@/types/bizops'
import { ApiError } from '@/types/common'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()
const ws = useWorkspace()

type KindTab = 'all' | 'client' | 'vendor'
const tab = ref<KindTab>('all')
const search = ref('')
const searchDebounced = refDebounced(search, 300)
const showArchived = ref(false)

const contactsQuery = useContactsQuery(() => ({
  kind: tab.value === 'all' ? undefined : tab.value,
  q: searchDebounced.value.trim() || undefined,
  include_archived: showArchived.value || undefined,
}))
const rows = computed(() => contactsQuery.data.value ?? [])

usePageHeader('Klien & Vendor', () => `${ws.kind.value === 'business' ? (ws.activeBusiness.value?.name ?? 'Bisnis') : 'Semua bisnis'} · ${rows.value.length} kontak`)

const sum = (key: 'total_collected' | 'outstanding' | 'total_spent') => rows.value.reduce((s, r) => s + r[key], 0)

const openId = computed(() => (typeof route.query.open === 'string' ? route.query.open : null))
function open(id: string) {
  void router.replace({ query: { ...route.query, open: id } })
}
function closeDrawer() {
  const { open: _open, ...rest } = route.query
  void router.replace({ query: rest })
}

const saveMut = useSaveContactMutation()
const deleteMut = useDeleteContactMutation()
const formTarget = ref<Contact | 'new' | null>(null)

function toInput(c: Contact, archived: boolean): ContactInput {
  return {
    business_id: c.business_id,
    kind: c.kind,
    name: c.name,
    pic_name: c.pic_name,
    email: c.email,
    phone: c.phone,
    address: c.address,
    tax_id: c.tax_id,
    default_due_days: c.default_due_days,
    notes: c.notes,
    archived,
  }
}

async function toggleArchive(c: Contact) {
  const archiving = !c.archived_at
  if (archiving) {
    const ok = await ask({
      header: `Arsipkan ${c.name}?`,
      message: 'Kontak tidak muncul lagi di pilihan invoice dan quotation. Riwayat transaksinya tetap tersimpan.',
      acceptLabel: 'Arsipkan',
    })
    if (!ok) return
  }
  saveMut.mutate({ id: c.id, body: toInput(c, archiving) })
}

async function remove(c: Contact) {
  const ok = await ask({ header: `Hapus ${c.name}?`, message: 'Kontak dihapus permanen dari direktori.', acceptLabel: 'Hapus', danger: true })
  if (!ok) return
  try {
    await deleteMut.mutateAsync(c.id)
    if (openId.value === c.id) closeDrawer()
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 409)) return
    // Kontak masih dipakai invoice/quotation/project: tawarkan arsip.
    const archive = await ask({
      header: 'Kontak masih dipakai',
      message: `${err.message} Arsipkan sekarang?`,
      acceptLabel: 'Arsipkan',
    })
    if (archive && !c.archived_at) saveMut.mutate({ id: c.id, body: toInput(c, true) })
  }
}

const showSkeleton = computed(() => contactsQuery.isPending.value && !rows.value.length)
const tableValue = computed(() =>
  showSkeleton.value ? (Array.from({ length: 5 }, (_, i) => ({ id: `sk-${i}` })) as unknown as Contact[]) : rows.value,
)
const isFiltered = computed(() => tab.value !== 'all' || !!search.value.trim() || showArchived.value)
</script>

<template>
  <div class="flex flex-col gap-4">
    <ul class="grid gap-4 sm:grid-cols-3">
      <li><StatCard label="Omzet terkumpul" :icon="PhTrendUp" :value="sum('total_collected')" :loading="showSkeleton" /></li>
      <li><StatCard label="Piutang" :icon="PhHandCoins" :value="sum('outstanding')" hint="Sisa invoice yang belum dibayar" :loading="showSkeleton" /></li>
      <li><StatCard label="Pengeluaran ke vendor" :icon="PhTrendDown" :value="sum('total_spent')" :loading="showSkeleton" /></li>
    </ul>

    <Tabs v-model:value="tab">
      <TabList>
        <Tab value="all">Semua</Tab>
        <Tab value="client">Klien</Tab>
        <Tab value="vendor">Vendor</Tab>
      </TabList>
    </Tabs>

    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari nama, PIC, email…" aria-label="Cari kontak" fluid />
      </IconField>
      <label class="flex items-center gap-2 text-label text-secondary">
        <ToggleSwitch v-model="showArchived" input-id="ct-show-archived" />
        Tampilkan arsip
      </label>
      <Button v-if="canWrite" label="Kontak baru" class="ml-auto" @click="formTarget = 'new'">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <QueryErrorState v-if="contactsQuery.isError.value" :error="contactsQuery.error.value" @retry="contactsQuery.refetch()" />

    <EmptyState
      v-else-if="!showSkeleton && !rows.length && !isFiltered"
      :icon="PhUsers"
      title="Belum ada klien atau vendor"
      description="Simpan data klien sekali, lalu pilih saat membuat invoice atau quotation. Omzet dan piutang per klien terhitung otomatis."
      :action-label="canWrite ? 'Tambah kontak' : undefined"
      @action="formTarget = 'new'"
    />

    <div v-else class="min-w-0 overflow-x-auto">
      <DataTable
        :value="tableValue"
        data-key="id"
        :row-hover="!showSkeleton"
        :pt="{ table: { class: 'min-w-160' }, bodyRow: { class: showSkeleton ? '' : 'cursor-pointer' } }"
        paginator
        :rows="25"
        :always-show-paginator="false"
        paginator-template="PrevPageLink PageLinks NextPageLink CurrentPageReport"
        current-page-report-template="{first}–{last} dari {totalRecords}"
        @row-click="!showSkeleton && open(($event.data as Contact).id)"
      >
        <template #empty>
          <p class="py-6 text-center text-label text-tertiary">Tidak ada kontak untuk filter ini.</p>
        </template>
        <Column header="Nama">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="9rem" />
            <div v-else class="flex min-w-0 flex-col gap-0.5">
              <span class="flex flex-wrap items-center gap-2">
                <span class="truncate font-medium text-ink">{{ row.name }}</span>
                <Tag v-if="row.archived_at" severity="secondary" value="Diarsipkan" />
              </span>
              <span v-if="row.pic_name" class="truncate text-caption text-tertiary">PIC: {{ row.pic_name }}</span>
            </div>
          </template>
        </Column>
        <Column header="Jenis">
          <template #body="{ data: row }">
            <Tag v-if="!showSkeleton" :severity="CONTACT_KIND[row.kind as Contact['kind']].severity" :value="CONTACT_KIND[row.kind as Contact['kind']].label" />
          </template>
        </Column>
        <Column header="Kontak">
          <template #body="{ data: row }">
            <div v-if="!showSkeleton" class="flex min-w-0 flex-col text-label text-secondary">
              <span class="truncate">{{ row.email || '—' }}</span>
              <span v-if="row.phone" class="truncate text-caption text-tertiary">{{ row.phone }}</span>
            </div>
          </template>
        </Column>
        <Column header="Omzet terkumpul" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="5rem" class="ml-auto" />
            <span v-else :class="['num whitespace-nowrap', row.total_collected ? 'text-income' : 'text-tertiary']">{{ formatRupiah(row.total_collected) }}</span>
          </template>
        </Column>
        <Column header="Piutang" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data: row }">
            <span v-if="!showSkeleton" :class="['num whitespace-nowrap', row.outstanding ? 'text-warning' : 'text-tertiary']">{{ formatRupiah(row.outstanding) }}</span>
          </template>
        </Column>
        <Column header="Pengeluaran" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data: row }">
            <span v-if="!showSkeleton" :class="['num whitespace-nowrap', row.total_spent ? 'text-ink' : 'text-tertiary']">{{ formatRupiah(row.total_spent) }}</span>
          </template>
        </Column>
      </DataTable>
    </div>

    <ContactDrawer
      :contact-id="openId"
      :can-write="canWrite"
      @close="closeDrawer"
      @edit="formTarget = $event"
      @toggle-archive="toggleArchive"
      @remove="remove"
    />
    <ContactFormDialog :contact="formTarget" :default-kind="tab === 'vendor' ? 'vendor' : 'client'" @close="formTarget = null" @saved="open($event.id)" />
  </div>
</template>
