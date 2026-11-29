<script setup lang="ts">
import { PhKanban, PhMagnifyingGlass, PhPlus } from '@phosphor-icons/vue'
import { refDebounced } from '@vueuse/core'
import Button from 'primevue/button'
import Card from 'primevue/card'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import ProgressBar from 'primevue/progressbar'
import SelectButton from 'primevue/selectbutton'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

import ProjectFormDialog from '@/components/domain/project/ProjectFormDialog.vue'
import EmptyState from '@/components/shared/EmptyState.vue'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useProjectsQuery } from '@/composables/project/useProjectQueries'
import { formatCompact, formatRupiah } from '@/lib/money'
import type { Project, ProjectStatus } from '@/types/project'

const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('invoice.write'))

const status = ref<ProjectStatus | 'all'>('active')
const search = ref('')
const q = refDebounced(search, 200)

const projectFilters = computed(() => ({
  status: status.value === 'all' ? undefined : status.value,
  q: q.value.trim() || undefined,
}))
const projectsQuery = useProjectsQuery(projectFilters)
const list = computed(() => projectsQuery.data.value ?? [])

usePageHeader('Project', () => `${list.value.length} project`)

const statusOptions = [
  { label: 'Aktif', value: 'active' },
  { label: 'Selesai', value: 'completed' },
  { label: 'Arsip', value: 'archived' },
  { label: 'Semua', value: 'all' },
]
const STATUS_TAG: Record<ProjectStatus, { label: string; severity: 'success' | 'secondary' | 'info' }> = {
  active: { label: 'Aktif', severity: 'success' },
  completed: { label: 'Selesai', severity: 'info' },
  archived: { label: 'Arsip', severity: 'secondary' },
}

function progress(p: Project): number | null {
  const s = p.summary
  const contract = s?.contract_value ?? p.contract_value
  if (!s || !contract) return null
  return Math.min(100, Math.round((s.invoiced_total * 100) / contract))
}

const dialogOpen = ref(false)
function onSaved(p: Project) {
  void router.push(`/dashboard/projects/${p.id}`)
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center gap-3">
      <IconField class="min-w-0 flex-1 basis-60">
        <InputIcon><PhMagnifyingGlass class="size-4" aria-hidden="true" /></InputIcon>
        <InputText v-model="search" placeholder="Cari project atau klien…" aria-label="Cari project" fluid />
      </IconField>
      <SelectButton v-model="status" :options="statusOptions" option-label="label" option-value="value" :allow-empty="false" aria-label="Filter status" />
      <Button v-if="canWrite" label="Project baru" @click="dialogOpen = true">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <EmptyState
      v-if="!list.length"
      :icon="PhKanban"
      title="Belum ada project"
      description="Kelompokkan invoice dan transaksi per klien untuk melihat tagihan, piutang, dan profit."
      :action-label="canWrite ? 'Buat project' : undefined"
      @action="dialogOpen = true"
    />

    <ul v-else class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <li v-for="p in list" :key="p.id" class="min-w-0">
        <RouterLink :to="`/dashboard/projects/${p.id}`" class="block h-full rounded-card">
          <Card class="h-full transition-colors hover:border-border-strong">
            <template #content>
              <div class="flex flex-col gap-3">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex min-w-0 flex-col">
                    <span class="truncate font-semibold">{{ p.name }}</span>
                    <span class="truncate text-label text-secondary">{{ p.client_name || 'Tanpa klien' }}<template v-if="p.business_name"> · {{ p.business_name }}</template></span>
                  </div>
                  <Tag :severity="STATUS_TAG[p.status].severity" :value="STATUS_TAG[p.status].label" />
                </div>

                <template v-if="p.summary">
                  <div class="flex flex-col gap-1">
                    <div class="flex items-baseline justify-between gap-2 text-label">
                      <span class="text-secondary">Ditagih</span>
                      <span class="num">
                        {{ formatCompact(p.summary.invoiced_total) }}
                        <span v-if="p.contract_value" class="text-tertiary">/ {{ formatCompact(p.contract_value) }}</span>
                      </span>
                    </div>
                    <ProgressBar
                      v-if="progress(p) !== null"
                      :value="progress(p)!"
                      :show-value="false"
                      class="h-1.5"
                      :aria-label="`Ditagih ${progress(p)}% dari kontrak`"
                    />
                  </div>
                  <div class="flex items-baseline justify-between gap-2 text-label">
                    <span class="text-secondary">Sisa piutang</span>
                    <span :class="['num font-semibold', p.summary.outstanding > 0 ? 'text-warning' : 'text-tertiary']">
                      {{ formatRupiah(p.summary.outstanding) }}
                    </span>
                  </div>
                </template>
              </div>
            </template>
          </Card>
        </RouterLink>
      </li>
    </ul>

    <ProjectFormDialog v-model:visible="dialogOpen" :project="null" @saved="onSaved" />
  </div>
</template>
