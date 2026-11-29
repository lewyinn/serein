<script setup lang="ts">
import { PhDeviceMobile, PhLaptop, PhSignOut } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { useRevokeOtherSessionsMutation, useRevokeSessionMutation } from '@/composables/auth/useAuthMutations'
import { useSessionsQuery } from '@/composables/auth/useAuthQueries'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { formatDateTime, formatRelativeTime } from '@/lib/dates'
import type { Session } from '@/types/auth'

const ask = useAppConfirm()
const sessionsQuery = useSessionsQuery()
const revokeSession = useRevokeSessionMutation()
const revokeOthers = useRevokeOtherSessionsMutation()

const rows = computed(() =>
  [...(sessionsQuery.data.value ?? [])].sort(
    (a, b) => Number(b.current) - Number(a.current) || b.last_seen_at.localeCompare(a.last_seen_at),
  ),
)
const others = computed(() => rows.value.filter((s) => !s.current).length)

function deviceOf(ua: string): { label: string; mobile: boolean } {
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Peramban'
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'perangkat lain'
  return { label: `${browser} di ${os}`, mobile: /Android|iPhone|iPad|Mobile/.test(ua) }
}

async function onRevoke(s: Session) {
  const ok = await ask({
    header: 'Cabut sesi ini?',
    message: `${deviceOf(s.user_agent).label} (${s.ip || 'IP tidak diketahui'}) akan langsung keluar.`,
    acceptLabel: 'Cabut',
    danger: true,
  })
  if (!ok) return
  await revokeSession.mutateAsync(s.id)
}

async function onRevokeOthers() {
  const ok = await ask({
    header: 'Cabut semua sesi lain?',
    message: `${others.value} perangkat lain akan langsung keluar. Sesi ini tetap aktif.`,
    acceptLabel: 'Cabut semua',
    danger: true,
  })
  if (!ok) return
  await revokeOthers.mutateAsync()
}
</script>

<template>
  <Card>
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-h2">Sesi aktif</h2>
        <Button v-if="others" label="Cabut semua sesi lain" severity="danger" text size="small" :loading="revokeOthers.isPending.value" @click="onRevokeOthers">
          <template #icon><PhSignOut class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </template>
    <template #content>
      <div class="min-w-0 overflow-x-auto">
        <DataTable :value="rows" data-key="id" size="small" :loading="sessionsQuery.isLoading.value">
          <template #empty><p class="py-4 text-center text-label text-tertiary">Belum ada sesi aktif.</p></template>
          <Column header="Perangkat">
            <template #body="{ data: s }">
              <span class="flex items-center gap-2">
                <component :is="deviceOf(s.user_agent).mobile ? PhDeviceMobile : PhLaptop" class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
                <span class="truncate" :title="s.user_agent">{{ deviceOf(s.user_agent).label }}</span>
                <Tag v-if="s.current" severity="success" value="Sesi ini" />
              </span>
            </template>
          </Column>
          <Column header="IP">
            <template #body="{ data: s }"><span class="num font-mono text-caption text-secondary">{{ s.ip || '—' }}</span></template>
          </Column>
          <Column header="Terakhir aktif">
            <template #body="{ data: s }">
              <span class="whitespace-nowrap text-label text-secondary" :title="formatDateTime(s.last_seen_at)">{{ formatRelativeTime(s.last_seen_at) }}</span>
            </template>
          </Column>
          <Column header-class="w-24">
            <template #body="{ data: s }">
              <Button v-if="!s.current" label="Cabut" text size="small" severity="danger" :aria-label="`Cabut sesi ${deviceOf(s.user_agent).label}`" @click="onRevoke(s)" />
            </template>
          </Column>
        </DataTable>
      </div>
    </template>
  </Card>
</template>
