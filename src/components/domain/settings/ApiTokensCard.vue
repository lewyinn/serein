<script setup lang="ts">
import { PhCheck, PhCopy, PhKey, PhPlus, PhTrash } from '@phosphor-icons/vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import Tabs from 'primevue/tabs'
import Tag from 'primevue/tag'
import { computed, ref } from 'vue'

import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { formatDate, formatDateTime, formatRelativeTime } from '@/lib/dates'
import { apiTokenService } from '@/services/api-token.service'
import type { APIToken, APITokenScope } from '@/types/api-token'

const qc = useQueryClient()
const ask = useAppConfirm()
const toast = useAppToast()

const queryKey = ['api-tokens'] as const

const tokensQuery = useQuery({
  queryKey,
  queryFn: () => apiTokenService.list(),
})

const createMut = useMutation({
  mutationFn: apiTokenService.create,
  onSuccess: () => qc.invalidateQueries({ queryKey }),
})

const revokeMut = useMutation({
  mutationFn: apiTokenService.revoke,
  onSuccess: () => {
    toast.success('Token dicabut', 'Klien MCP tidak lagi bisa memakai token tersebut.')
    return qc.invalidateQueries({ queryKey })
  },
  onError: (e) => toast.error(e, 'Gagal mencabut token'),
})

const dialogOpen = ref(false)
const name = ref('')
const scope = ref<APITokenScope>('read_write')
const expiresInDays = ref<number | null>(null)
const formError = ref('')
const createdPlainToken = ref<string | null>(null)
const copiedKey = ref<string | null>(null)

const scopeOptions: Array<{ label: string; value: APITokenScope }> = [
  { label: 'Baca & Tulis (tanpa hapus)', value: 'read_write' },
  { label: 'Hanya Baca (read-only)', value: 'read' },
]

const mcpUrl = computed(() => {
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
  if (base && /^https?:\/\//i.test(base)) {
    return base.replace(/\/api\/?$/, '') + '/mcp'
  }
  return 'https://api.serein.lewyinnndev.my.id/mcp'
})

const displayToken = computed(() => createdPlainToken.value || '<ISI_TOKEN_MCP_ANDA>')

const antigravitySnippet = computed(() =>
  JSON.stringify(
    {
      mcpServers: {
        serein: {
          serverUrl: mcpUrl.value,
          headers: {
            Authorization: `Bearer ${displayToken.value}`,
          },
        },
      },
    },
    null,
    2,
  ),
)

const claudeCodeSnippet = computed(
  () => `claude mcp add --transport http serein ${mcpUrl.value} --header "Authorization: Bearer ${displayToken.value}"`,
)

const claudeDesktopSnippet = computed(() =>
  JSON.stringify(
    {
      mcpServers: {
        serein: {
          command: 'npx',
          args: ['-y', 'mcp-remote', mcpUrl.value, '--header', `Authorization: Bearer ${displayToken.value}`],
        },
      },
    },
    null,
    2,
  ),
)

function openCreate() {
  name.value = ''
  scope.value = 'read_write'
  expiresInDays.value = null
  formError.value = ''
  createdPlainToken.value = null
  dialogOpen.value = true
}

async function onCreate() {
  const trimmed = name.value.trim()
  if (!trimmed) {
    formError.value = 'Nama token wajib diisi.'
    return
  }
  formError.value = ''
  try {
    const res = await createMut.mutateAsync({
      name: trimmed,
      scope: scope.value,
      expires_in_days: expiresInDays.value ?? undefined,
    })
    createdPlainToken.value = res.plain_token
    toast.success('Token MCP dibuat', 'Salin token sekarang karena tidak akan ditampilkan lagi.')
  } catch (e) {
    toast.error(e, 'Gagal membuat token')
  }
}

async function onRevoke(t: APIToken) {
  const ok = await ask({
    header: 'Cabut token MCP?',
    message: `Token "${t.name}" (${t.prefix}…) akan langsung berhenti bekerja di semua klien AI.`,
    acceptLabel: 'Cabut',
    danger: true,
  })
  if (!ok) return
  await revokeMut.mutateAsync(t.id)
}

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    toast.success('Tersalin ke clipboard')
    window.setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 2000)
  } catch {
    toast.error('Tidak bisa menyalin otomatis. Salin secara manual.')
  }
}

function statusOf(t: APIToken): { label: string; severity: 'success' | 'danger' | 'warn' } {
  if (t.revoked_at) return { label: 'Dicabut', severity: 'danger' }
  if (t.expires_at && new Date(t.expires_at).getTime() <= Date.now()) return { label: 'Kedaluwarsa', severity: 'warn' }
  return { label: 'Aktif', severity: 'success' }
}
</script>

<template>
  <Card>
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-col gap-0.5">
          <h2 class="text-h2">MCP Serein (API Token)</h2>
          <p class="text-caption font-normal text-secondary">
            Hubungkan Serein ke Antigravity, Claude Code, atau Claude Desktop lewat endpoint
            <code class="font-mono text-ink">{{ mcpUrl }}</code>.
          </p>
        </div>
        <Button label="Buat token MCP" size="small" @click="openCreate">
          <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </template>
    <template #content>
      <div class="min-w-0 overflow-x-auto">
        <DataTable :value="tokensQuery.data.value ?? []" data-key="id" size="small" :loading="tokensQuery.isLoading.value">
          <template #empty>
            <p class="py-4 text-center text-label text-tertiary">Belum ada token MCP. Buat token untuk menyambungkan klien AI.</p>
          </template>
          <Column header="Nama">
            <template #body="{ data: t }">
              <div class="flex items-center gap-2">
                <PhKey class="size-4 shrink-0 text-tertiary" aria-hidden="true" />
                <div class="flex flex-col">
                  <span class="text-label text-ink">{{ t.name }}</span>
                  <span class="font-mono text-caption text-tertiary">{{ t.prefix }}…</span>
                </div>
              </div>
            </template>
          </Column>
          <Column header="Izin">
            <template #body="{ data: t }">
              <Tag :severity="t.scope === 'read_write' ? 'info' : 'secondary'" :value="t.scope === 'read_write' ? 'Baca & Tulis' : 'Hanya Baca'" />
            </template>
          </Column>
          <Column header="Status">
            <template #body="{ data: t }">
              <Tag :severity="statusOf(t).severity" :value="statusOf(t).label" />
            </template>
          </Column>
          <Column header="Terakhir dipakai">
            <template #body="{ data: t }">
              <span v-if="t.last_used_at" class="whitespace-nowrap text-label text-secondary" :title="formatDateTime(t.last_used_at)">
                {{ formatRelativeTime(t.last_used_at) }}
              </span>
              <span v-else class="text-caption text-tertiary">Belum pernah</span>
            </template>
          </Column>
          <Column header="Berlaku hingga">
            <template #body="{ data: t }">
              <span class="whitespace-nowrap text-caption text-secondary">{{ t.expires_at ? formatDate(t.expires_at.slice(0, 10)) : 'Tanpa batas' }}</span>
            </template>
          </Column>
          <Column header-class="w-24">
            <template #body="{ data: t }">
              <Button
                v-if="!t.revoked_at"
                label="Cabut"
                text
                size="small"
                severity="danger"
                :aria-label="`Cabut token ${t.name}`"
                @click="onRevoke(t)"
              >
                <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
              </Button>
            </template>
          </Column>
        </DataTable>
      </div>
    </template>
  </Card>

  <Dialog v-model:visible="dialogOpen" modal :header="createdPlainToken ? 'Token MCP berhasil dibuat' : 'Buat token MCP baru'" class="w-full max-w-xl">
    <div v-if="!createdPlainToken" class="flex flex-col gap-4">
      <div class="flex flex-col gap-1.5">
        <label for="pat-name" class="text-label text-secondary">Nama klien / perangkat</label>
        <InputText id="pat-name" v-model="name" maxlength="80" placeholder="Mis. Antigravity Laptop atau Claude Code" fluid @keydown.enter="onCreate" />
        <small v-if="formError" class="text-expense">{{ formError }}</small>
      </div>
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-1.5">
          <label for="pat-scope" class="text-label text-secondary">Izin akses</label>
          <Select v-model="scope" input-id="pat-scope" :options="scopeOptions" option-label="label" option-value="value" fluid />
        </div>
        <div class="flex flex-col gap-1.5">
          <label for="pat-exp" class="text-label text-secondary">Masa berlaku (hari, opsional)</label>
          <InputNumber v-model="expiresInDays" input-id="pat-exp" :min="1" :max="3650" placeholder="Kosong = tanpa batas" fluid />
        </div>
      </div>
      <div class="flex justify-end gap-2 pt-2">
        <Button label="Batal" severity="secondary" text @click="dialogOpen = false" />
        <Button label="Buat token" :loading="createMut.isPending.value" @click="onCreate" />
      </div>
    </div>

    <div v-else class="flex flex-col gap-4">
      <Message severity="warn" :closable="false">
        Salin token ini sekarang. Demi keamanan, token mentah hanya ditampilkan satu kali ini saja.
      </Message>
      <div class="flex items-center gap-2 rounded-control border border-border bg-surface-muted p-2.5">
        <code class="min-w-0 flex-1 break-all font-mono text-caption text-ink">{{ createdPlainToken }}</code>
        <Button size="small" severity="secondary" text :aria-label="'Salin token'" @click="copyText('token', createdPlainToken!)">
          <template #icon>
            <PhCheck v-if="copiedKey === 'token'" class="size-4 text-income" aria-hidden="true" />
            <PhCopy v-else class="size-4" aria-hidden="true" />
          </template>
        </Button>
      </div>

      <Tabs value="antigravity">
        <TabList>
          <Tab value="antigravity">Antigravity</Tab>
          <Tab value="claude-code">Claude Code</Tab>
          <Tab value="claude-desktop">Claude Desktop</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="antigravity">
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-caption text-secondary">Tempel ke <code>mcp_config.json</code> Antigravity:</span>
                <Button label="Salin" size="small" text @click="copyText('agy', antigravitySnippet)" />
              </div>
              <pre class="overflow-x-auto rounded-control border border-border bg-surface-muted p-3 font-mono text-caption text-ink">{{ antigravitySnippet }}</pre>
            </div>
          </TabPanel>
          <TabPanel value="claude-code">
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-caption text-secondary">Jalankan di terminal:</span>
                <Button label="Salin" size="small" text @click="copyText('cc', claudeCodeSnippet)" />
              </div>
              <pre class="overflow-x-auto rounded-control border border-border bg-surface-muted p-3 font-mono text-caption text-ink">{{ claudeCodeSnippet }}</pre>
            </div>
          </TabPanel>
          <TabPanel value="claude-desktop">
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-caption text-secondary">Tempel ke <code>claude_desktop_config.json</code>:</span>
                <Button label="Salin" size="small" text @click="copyText('cd', claudeDesktopSnippet)" />
              </div>
              <pre class="overflow-x-auto rounded-control border border-border bg-surface-muted p-3 font-mono text-caption text-ink">{{ claudeDesktopSnippet }}</pre>
            </div>
          </TabPanel>
        </TabPanels>
      </Tabs>

      <div class="flex justify-end pt-2">
        <Button label="Selesai" @click="dialogOpen = false" />
      </div>
    </div>
  </Dialog>
</template>
