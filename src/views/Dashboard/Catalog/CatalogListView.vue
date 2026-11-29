<script setup lang="ts">
import { PhArchive, PhBookOpen, PhMagnifyingGlass, PhPencilSimple, PhPlus, PhTrash, PhTrayArrowUp } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref } from 'vue'

import CatalogFormDialog from '@/components/domain/catalog/CatalogFormDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useDeleteCatalogMutation, useSaveCatalogMutation } from '@/composables/bizops/useBizOpsMutations'
import { useCatalogQuery } from '@/composables/bizops/useBizOpsQueries'
import { useWorkspace } from '@/composables/business/useWorkspace'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { formatRupiah } from '@/lib/money'
import type { CatalogService } from '@/types/bizops'

const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()
const ws = useWorkspace()

const search = ref('')
const searchDebounced = refDebounced(search, 300)
const showArchived = ref(false)
const catalogQuery = useCatalogQuery(() => searchDebounced.value.trim(), showArchived)
const rows = computed(() => catalogQuery.data.value ?? [])
const activeCount = computed(() => rows.value.filter((r) => !r.archived_at).length)

usePageHeader('Katalog Layanan', () => `${activeCount.value} layanan aktif`)

const saveMut = useSaveCatalogMutation()
const deleteMut = useDeleteCatalogMutation()
const editing = ref<CatalogService | 'new' | null>(null)

const businessName = (id: string | null) => (id ? (ws.businesses.value.find((b) => b.id === id)?.name ?? 'Bisnis lain') : 'Semua bisnis')

async function toggleArchive(s: CatalogService) {
  const archiving = !s.archived_at
  if (archiving) {
    const ok = await ask({
      header: `Arsipkan ${s.name}?`,
      message: 'Layanan tidak muncul lagi di pilihan katalog. Invoice dan quotation lama tidak berubah.',
      acceptLabel: 'Arsipkan',
    })
    if (!ok) return
  }
  saveMut.mutate({
    id: s.id,
    body: {
      business_id: s.business_id,
      code: s.code,
      name: s.name,
      description: s.description,
      unit: s.unit,
      unit_price: s.unit_price,
      archived: archiving,
    },
  })
}

async function remove(s: CatalogService) {
  const ok = await ask({
    header: `Hapus ${s.name}?`,
    message: 'Layanan dihapus dari katalog. Baris invoice dan quotation yang sudah memakainya tetap utuh.',
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (ok) deleteMut.mutate(s.id)
}

const showSkeleton = computed(() => catalogQuery.isPending.value && !rows.value.length)
const tableValue = computed(() =>
  showSkeleton.value ? (Array.from({ length: 4 }, (_, i) => ({ id: `sk-${i}` })) as unknown as CatalogService[]) : rows.value,
)
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-secondary">Daftar harga layanan yang sering ditawarkan. Ambil langsung saat menyusun invoice atau quotation.</p>

    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari kode atau nama layanan…" aria-label="Cari layanan" fluid />
      </IconField>
      <label class="flex items-center gap-2 text-label text-secondary">
        <ToggleSwitch v-model="showArchived" input-id="cat-archived" />
        Tampilkan arsip
      </label>
      <Button v-if="canWrite" label="Layanan baru" class="ml-auto" @click="editing = 'new'">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <QueryErrorState v-if="catalogQuery.isError.value" :error="catalogQuery.error.value" @retry="catalogQuery.refetch()" />

    <EmptyState
      v-else-if="!showSkeleton && !rows.length && !search.trim()"
      :icon="PhBookOpen"
      title="Katalog masih kosong"
      description="Simpan layanan beserta harganya sekali, lalu pakai berulang di invoice dan quotation tanpa mengetik ulang."
      :action-label="canWrite ? 'Tambah layanan' : undefined"
      @action="editing = 'new'"
    />

    <div v-else class="min-w-0 overflow-x-auto">
      <DataTable :value="tableValue" data-key="id" :row-hover="!showSkeleton" :pt="{ table: { class: 'min-w-160' } }">
        <template #empty>
          <p class="py-6 text-center text-label text-tertiary">Tidak ada layanan yang cocok.</p>
        </template>
        <Column header="Kode" header-class="w-28">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="4rem" />
            <span v-else class="font-mono text-label text-secondary">{{ row.code || '—' }}</span>
          </template>
        </Column>
        <Column header="Layanan">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="10rem" />
            <div v-else class="flex min-w-0 flex-col gap-0.5">
              <span class="flex flex-wrap items-center gap-2">
                <span class="font-medium text-ink">{{ row.name }}</span>
                <Tag v-if="row.archived_at" severity="secondary" value="Diarsipkan" />
              </span>
              <span v-if="row.description" class="line-clamp-2 text-caption text-tertiary">{{ row.description }}</span>
              <span v-if="ws.kind.value !== 'business' || !row.business_id" class="text-caption text-tertiary">{{ businessName(row.business_id) }}</span>
            </div>
          </template>
        </Column>
        <Column header="Satuan" header-class="w-28">
          <template #body="{ data: row }">
            <span v-if="!showSkeleton" class="text-label text-secondary">{{ row.unit || '—' }}</span>
          </template>
        </Column>
        <Column header="Harga" header-class="w-40" :pt="{ columnHeaderContent: { class: 'justify-end' } }" body-class="text-right">
          <template #body="{ data: row }">
            <Skeleton v-if="showSkeleton" width="6rem" class="ml-auto" />
            <span v-else class="num whitespace-nowrap font-semibold">{{ formatRupiah(row.unit_price) }}</span>
          </template>
        </Column>
        <Column v-if="canWrite" header-class="w-32">
          <template #body="{ data: row }">
            <div v-if="!showSkeleton" class="flex justify-end gap-1">
              <Button v-tooltip.top="'Ubah'" text rounded size="small" severity="secondary" :aria-label="`Ubah ${row.name}`" @click="editing = row">
                <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
              </Button>
              <Button
                v-tooltip.top="row.archived_at ? 'Pulihkan' : 'Arsipkan'"
                text
                rounded
                size="small"
                severity="secondary"
                :aria-label="`${row.archived_at ? 'Pulihkan' : 'Arsipkan'} ${row.name}`"
                @click="toggleArchive(row)"
              >
                <template #icon><component :is="row.archived_at ? PhTrayArrowUp : PhArchive" class="size-4" aria-hidden="true" /></template>
              </Button>
              <Button v-tooltip.top="'Hapus'" text rounded size="small" severity="danger" :aria-label="`Hapus ${row.name}`" @click="remove(row)">
                <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
              </Button>
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <CatalogFormDialog :item="editing" @close="editing = null" />
  </div>
</template>
