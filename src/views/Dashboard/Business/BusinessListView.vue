<script setup lang="ts">
import { PhArchive, PhBuildings, PhCheck, PhPencilSimple, PhPlus, PhTrash, PhTrayArrowUp } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Panel from 'primevue/panel'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import BusinessFormDialog from '@/components/domain/business/BusinessFormDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useDeleteBusinessMutation, useSaveBusinessMutation } from '@/composables/business/useBusinessMutations'
import { useBusinessesQuery } from '@/composables/business/useBusinessQueries'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useWorkspaceStore } from '@/stores/workspace'
import type { Business, BusinessInput } from '@/types/business'

const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const ask = useAppConfirm()
const workspace = useWorkspaceStore()

const businessesQuery = useBusinessesQuery(true)
const saveMut = useSaveBusinessMutation()
const deleteMut = useDeleteBusinessMutation()

const all = computed(() => businessesQuery.data.value ?? [])
const active = computed(() => all.value.filter((b) => !b.archived_at))
const archived = computed(() => all.value.filter((b) => !!b.archived_at))

usePageHeader('Kelola Bisnis', () => `${active.value.length} bisnis aktif`)

const editing = ref<Business | 'new' | null>(null)
const showArchived = ref(false)

function toInput(b: Business, archivedFlag: boolean): BusinessInput {
  return {
    name: b.name,
    code: b.code,
    color: b.color,
    invoice_number_format: b.invoice_number_format,
    issuer: b.issuer,
    quotation_number_format: b.quotation_number_format,
    default_account_id: b.default_account_id,
    archived: archivedFlag,
  }
}

async function toggleArchive(b: Business) {
  const archiving = !b.archived_at
  if (archiving) {
    const ok = await ask({
      header: `Arsipkan ${b.name}?`,
      message: 'Bisnis tidak muncul lagi di pemilih workspace dan form. Data lamanya tetap tersimpan dan bisa dipulihkan.',
      acceptLabel: 'Arsipkan',
    })
    if (!ok) return
  }
  await saveMut.mutateAsync({ id: b.id, body: toInput(b, archiving) })
  if (archiving && workspace.current === b.id) workspace.setWorkspace('all')
}

async function remove(b: Business) {
  const ok = await ask({
    header: `Hapus ${b.name}?`,
    message: 'Hanya bisa dihapus bila belum dipakai transaksi, project, jadwal, langganan, atau invoice. Bila sudah dipakai, arsipkan saja.',
    acceptLabel: 'Hapus',
    danger: true,
  })
  if (!ok) return
  await deleteMut.mutateAsync(b.id)
  if (workspace.current === b.id) workspace.setWorkspace('all')
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="max-w-2xl text-label text-secondary">
        Tiap bisnis jadi workspace sendiri: transaksi, project, jadwal, langganan, dan invoice-nya terpisah. Akun dipakai bersama.
      </p>
      <Button v-if="canWrite" label="Bisnis baru" @click="editing = 'new'">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <QueryErrorState v-if="businessesQuery.isError.value" :error="businessesQuery.error.value" @retry="businessesQuery.refetch()" />

    <ul v-else-if="businessesQuery.isPending.value" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <li v-for="i in 3" :key="i"><Skeleton height="8rem" /></li>
    </ul>

    <EmptyState
      v-else-if="!active.length"
      title="Belum ada bisnis"
      description="Buat bisnis pertama Anda, lalu pilih di pemilih workspace untuk melihat datanya saja."
      :icon="PhBuildings"
      :action-label="canWrite ? 'Buat bisnis' : undefined"
      @action="editing = 'new'"
    />

    <ul v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <li v-for="b in active" :key="b.id">
        <Card class="h-full">
          <template #content>
            <div class="flex flex-col gap-3">
              <div class="flex items-start justify-between gap-3">
                <div class="flex min-w-0 items-center gap-2.5">
                  <span class="size-3 shrink-0 rounded-full bg-accent" :style="b.color ? { backgroundColor: b.color } : undefined" aria-hidden="true" />
                  <h2 class="truncate text-h2">{{ b.name }}</h2>
                </div>
                <Tag severity="secondary" :value="b.code" class="font-mono" />
              </div>
              <dl class="grid grid-cols-3 gap-x-3 gap-y-1 text-label">
                <dt class="text-tertiary">Nomor</dt>
                <dd class="col-span-2 truncate font-mono text-secondary">{{ b.invoice_number_format || 'Format Pengaturan' }}</dd>
                <dt class="text-tertiary">Penerbit</dt>
                <dd class="col-span-2 truncate text-secondary">{{ b.issuer?.email || b.issuer?.address || 'Profil belum diisi' }}</dd>
              </dl>
              <div class="flex flex-wrap items-center gap-1 border-t border-border pt-3">
                <Button
                  v-if="workspace.current !== b.id"
                  label="Buka workspace"
                  size="small"
                  outlined
                  severity="secondary"
                  @click="workspace.setWorkspace(b.id)"
                />
                <Tag v-else severity="success" value="Workspace aktif">
                  <template #icon><PhCheck class="size-3.5" aria-hidden="true" /></template>
                </Tag>
                <template v-if="canWrite">
                  <Button v-tooltip.top="'Ubah'" text rounded size="small" severity="secondary" aria-label="Ubah bisnis" class="ml-auto" @click="editing = b">
                    <template #icon><PhPencilSimple class="size-4" aria-hidden="true" /></template>
                  </Button>
                  <Button v-tooltip.top="'Arsipkan'" text rounded size="small" severity="secondary" aria-label="Arsipkan bisnis" @click="toggleArchive(b)">
                    <template #icon><PhArchive class="size-4" aria-hidden="true" /></template>
                  </Button>
                  <Button v-tooltip.top="'Hapus'" text rounded size="small" severity="danger" aria-label="Hapus bisnis" @click="remove(b)">
                    <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
                  </Button>
                </template>
              </div>
            </div>
          </template>
        </Card>
      </li>
    </ul>

    <Panel v-if="archived.length" header="Bisnis diarsipkan" toggleable :collapsed="!showArchived" @update:collapsed="showArchived = !$event">
      <ul class="flex flex-col divide-y divide-border">
        <li v-for="b in archived" :key="b.id" class="flex items-center justify-between gap-3 py-2">
          <span class="flex min-w-0 items-center gap-2">
            <span class="size-2.5 shrink-0 rounded-full bg-accent" :style="b.color ? { backgroundColor: b.color } : undefined" aria-hidden="true" />
            <span class="truncate text-label">{{ b.name }}</span>
            <span class="font-mono text-caption text-tertiary">{{ b.code }}</span>
          </span>
          <div v-if="canWrite" class="flex shrink-0 gap-1">
            <Button label="Pulihkan" text size="small" @click="toggleArchive(b)">
              <template #icon><PhTrayArrowUp class="size-4" aria-hidden="true" /></template>
            </Button>
            <Button text rounded size="small" severity="danger" aria-label="Hapus bisnis" @click="remove(b)">
              <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </li>
      </ul>
    </Panel>

    <BusinessFormDialog :business="editing" @close="editing = null" />
  </div>
</template>
