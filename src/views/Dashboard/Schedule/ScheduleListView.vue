<script setup lang="ts">
import { PhCalendarCheck, PhPlus, PhRepeat } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import EmptyState from '@/components/shared/EmptyState.vue'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { useUpdateScheduleMutation } from '@/composables/schedule/useScheduleMutations'
import { useSchedulesQuery } from '@/composables/schedule/useScheduleQueries'
import { formatDate, formatRelativeDay } from '@/lib/dates'
import { formatSigned } from '@/lib/money'
import { scopeTag } from '@/lib/tags'
import type { Scope } from '@/types/common'
import type { Schedule } from '@/types/schedule'

const route = useRoute()
const router = useRouter()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const toast = useAppToast()

const isBusinessMode = computed(() => route.path.startsWith('/dashboard/business'))
const modeScope = computed<Scope>(() => (isBusinessMode.value ? 'business' : 'personal'))
const basePath = computed(() => (isBusinessMode.value ? '/dashboard/business/schedules' : '/dashboard/schedules'))

const schedulesQuery = useSchedulesQuery(undefined, modeScope)
const updateMut = useUpdateScheduleMutation()

const list = computed(() =>
  [...(schedulesQuery.data.value ?? [])].sort((a, b) => {
    if (a.active !== b.active) return a.active ? -1 : 1
    return (a.next_occurrence ?? '9999').localeCompare(b.next_occurrence ?? '9999')
  }),
)
const activeCount = computed(() => list.value.filter((s) => s.active).length)

usePageHeader(
  () => (isBusinessMode.value ? 'Jadwal Bisnis' : 'Jadwal Pribadi'),
  () => `${activeCount.value} jadwal aktif`,
)

async function setActive(s: Schedule, active: boolean) {
  await updateMut.mutateAsync({ id: s.id, body: { active } })
  toast.success(active ? `${s.name} diaktifkan` : `${s.name} dijeda`)
}

const amountClass = (s: Schedule) => (s.kind === 'income' ? 'text-income' : s.kind === 'expense' ? 'text-expense' : 'text-transfer')
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-secondary">
        {{
          isBusinessMode
            ? 'Jadwal pengeluaran operasional & retainer rutin bisnis.'
            : 'Transaksi rutin pribadi dibuat otomatis atau menunggu konfirmasimu saat jatuh tempo.'
        }}
      </p>
      <Button v-if="canWrite" label="Jadwal baru" @click="router.push(`${basePath}/new`)">
        <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
      </Button>
    </div>

    <EmptyState
      v-if="!schedulesQuery.isPending.value && !list.length"
      :icon="PhRepeat"
      title="Belum ada jadwal"
      :description="
        isBusinessMode
          ? 'Catat pengeluaran server bulanan, lisensi SaaS, atau retainer bisnis.'
          : 'Gaji, cicilan, langganan pribadi, atau sewa: catat sekali, Serein yang mengulang.'
      "
      :action-label="canWrite ? 'Buat jadwal' : undefined"
      @action="router.push(`${basePath}/new`)"
    />

    <ul v-else-if="list.length" class="grid gap-4 md:grid-cols-2">
      <li v-for="s in list" :key="s.id" class="min-w-0">
        <Card :class="['h-full', !s.active && 'opacity-70']">
          <template #content>
            <div class="flex flex-col gap-3">
              <div class="flex items-start justify-between gap-3">
                <RouterLink :to="`${basePath}/${s.id}`" class="flex min-w-0 flex-col gap-0.5 rounded-control">
                  <span class="truncate font-semibold">{{ s.name }}</span>
                  <span class="flex items-center gap-1.5 text-label text-secondary">
                    <PhRepeat class="size-3.5 shrink-0" aria-hidden="true" />
                    <span class="truncate">{{ s.rule_text }}</span>
                  </span>
                </RouterLink>
                <ToggleSwitch
                  v-if="canWrite"
                  :model-value="s.active"
                  :aria-label="`${s.active ? 'Jeda' : 'Aktifkan'} ${s.name}`"
                  @update:model-value="setActive(s, $event)"
                />
              </div>

              <div class="flex items-end justify-between gap-3">
                <div class="flex min-w-0 flex-col gap-1">
                  <span v-if="s.active && s.next_occurrence" class="flex items-center gap-1.5 text-label">
                    <PhCalendarCheck class="size-3.5 text-tertiary" aria-hidden="true" />
                    {{ formatDate(s.next_occurrence) }}
                    <span class="text-tertiary">· {{ formatRelativeDay(s.next_occurrence) }}</span>
                  </span>
                  <span v-else class="text-label text-tertiary">{{ s.active ? 'Tidak ada kejadian lagi' : 'Dijeda' }}</span>
                  <div class="flex flex-wrap gap-1">
                    <Tag :severity="s.mode === 'auto' ? 'success' : 'warn'" :value="s.mode === 'auto' ? 'Otomatis' : 'Konfirmasi'" />
                    <Tag v-if="s.scope" :severity="scopeTag(s.scope).severity" :value="scopeTag(s.scope).label" />
                  </div>
                </div>
                <span :class="['num shrink-0 font-semibold', amountClass(s)]">{{ formatSigned(s.amount, s.kind) }}</span>
              </div>
            </div>
          </template>
        </Card>
      </li>
    </ul>
  </div>
</template>
