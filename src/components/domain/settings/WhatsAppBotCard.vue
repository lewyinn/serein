<script setup lang="ts">
import { PhPlug, PhQrCode, PhSignOut, PhWhatsappLogo } from '@phosphor-icons/vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import QRCode from 'qrcode'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, watch } from 'vue'

import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'
import { whatsappService } from '@/services/whatsapp.service'

const qc = useQueryClient()
const ask = useAppConfirm()
const toast = useAppToast()

const configQuery = useQuery({
  queryKey: ['whatsapp-config'],
  queryFn: () => whatsappService.getConfig(),
})

const modelsQuery = useQuery({
  queryKey: ['whatsapp-models'],
  queryFn: () => whatsappService.listModels(),
  staleTime: 10 * 60 * 1000,
})

const statusQuery = useQuery({
  queryKey: ['whatsapp-status'],
  queryFn: () => whatsappService.status(),
  refetchInterval: (q) => (q.state.data?.state === 'qr_ready' ? 3000 : false),
})

const enabled = ref(false)
const claudeModel = ref('claude-sonnet-5')
const ownerNumber = ref('')
const qrDataUrl = ref('')

watch(
  () => configQuery.data.value,
  (cfg) => {
    if (!cfg) return
    enabled.value = cfg.enabled
    claudeModel.value = cfg.claude_model || 'claude-sonnet-5'
    ownerNumber.value = cfg.owner_wa_number
  },
  { immediate: true },
)

watch(
  () => statusQuery.data.value?.qr_code,
  async (code) => {
    if (!code) {
      qrDataUrl.value = ''
      return
    }
    try {
      qrDataUrl.value = await QRCode.toDataURL(code, { width: 240, margin: 2 })
    } catch {
      qrDataUrl.value = ''
    }
  },
  { immediate: true },
)

const modelOptions = computed(() => {
  const list = modelsQuery.data.value ?? []
  const options = list.map((m) => ({ label: `${m.display_name} (${m.id})`, value: m.id }))
  if (claudeModel.value && !options.some((o) => o.value === claudeModel.value)) {
    options.unshift({ label: claudeModel.value, value: claudeModel.value })
  }
  return options
})

const statusTag = computed(() => {
  const st = statusQuery.data.value?.state ?? 'disconnected'
  if (st === 'connected') return { label: 'Terhubung', severity: 'success' as const }
  if (st === 'qr_ready') return { label: 'Menunggu scan QR', severity: 'warn' as const }
  return { label: 'Terputus', severity: 'secondary' as const }
})

const saveMut = useMutation({
  mutationFn: whatsappService.updateConfig,
  onSuccess: () => {
    toast.success('Pengaturan WhatsApp AI disimpan', 'Model & konfigurasi langsung aktif tanpa restart.')
    return qc.invalidateQueries({ queryKey: ['whatsapp-config'] })
  },
  onError: (e) => toast.error(e, 'Gagal menyimpan pengaturan'),
})

const connectMut = useMutation({
  mutationFn: whatsappService.connect,
  onSuccess: (st) => {
    qc.setQueryData(['whatsapp-status'], st)
    if (st.state === 'connected') toast.success('WhatsApp terhubung')
    else toast.info('Scan QR Code', 'Buka WhatsApp di HP nomor bot → Perangkat tertaut → Tautkan perangkat.')
  },
  onError: (e) => toast.error(e, 'Gagal menghubungkan WhatsApp'),
})

const disconnectMut = useMutation({
  mutationFn: whatsappService.disconnect,
  onSuccess: () => {
    toast.success('Koneksi WhatsApp diputus')
    return qc.invalidateQueries({ queryKey: ['whatsapp-status'] })
  },
  onError: (e) => toast.error(e, 'Gagal memutus WhatsApp'),
})

async function onSave() {
  await saveMut.mutateAsync({
    enabled: enabled.value,
    claude_model: claudeModel.value.trim(),
    owner_wa_number: ownerNumber.value.trim(),
  })
}

async function onDisconnect() {
  const ok = await ask({
    header: 'Putuskan sesi WhatsApp Bot?',
    message: 'Sesi perangkat tertaut akan keluar dan Anda perlu scan QR ulang untuk menghubungkan kembali.',
    acceptLabel: 'Putuskan',
    danger: true,
  })
  if (!ok) return
  await disconnectMut.mutateAsync()
}
</script>

<template>
  <Card>
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <PhWhatsappLogo class="size-5 text-income" aria-hidden="true" />
          <h2 class="text-h2">Chatbot Serein AI (WhatsApp)</h2>
        </div>
        <div class="flex items-center gap-2">
          <Tag :severity="statusTag.severity" :value="statusTag.label" />
          <span v-if="statusQuery.data.value?.bot_phone" class="font-mono text-caption text-secondary">
            +{{ statusQuery.data.value.bot_phone }}
          </span>
        </div>
      </div>
    </template>
    <template #content>
      <div class="flex flex-col gap-5">
        <Message v-if="configQuery.data.value && !configQuery.data.value.has_api_key" severity="warn" :closable="false">
          <code>ANTHROPIC_API_KEY</code> belum diatur di file <code>.env</code> server. Tambahkan key Claude di server agar bot bisa membalas chat.
        </Message>

        <Message v-if="statusQuery.data.value?.last_error" severity="error" :closable="false">
          {{ statusQuery.data.value.last_error }}
        </Message>

        <div class="flex items-center justify-between gap-3 rounded-card border border-border p-3">
          <div class="flex flex-col gap-0.5">
            <label for="wa-enabled" class="text-label text-ink">Aktifkan asisten WhatsApp</label>
            <span class="text-caption text-secondary">Bot hanya merespons chat teks 1-ke-1 dari nomor WhatsApp pemilik di bawah.</span>
          </div>
          <ToggleSwitch v-model="enabled" input-id="wa-enabled" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex flex-col gap-1.5">
            <label for="wa-model" class="text-label text-secondary">Model Claude</label>
            <Select
              v-model="claudeModel"
              input-id="wa-model"
              :options="modelOptions"
              option-label="label"
              option-value="value"
              editable
              placeholder="claude-sonnet-5"
              fluid
            />
            <span class="text-caption text-tertiary">Bisa pilih dari daftar atau ketik ID model baru; langsung berlaku tanpa restart.</span>
          </div>
          <div class="flex flex-col gap-1.5">
            <label for="wa-owner" class="text-label text-secondary">Nomor WhatsApp Pemilik (Whitelist)</label>
            <InputText id="wa-owner" v-model="ownerNumber" placeholder="6281234567890" fluid />
            <span class="text-caption text-tertiary">Format 628… atau 08… — pesan dari nomor lain otomatis diabaikan.</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <Button
              v-if="statusQuery.data.value?.state !== 'connected'"
              label="Hubungkan WhatsApp (QR)"
              severity="secondary"
              size="small"
              :loading="connectMut.isPending.value"
              @click="connectMut.mutate()"
            >
              <template #icon><PhQrCode class="size-4" aria-hidden="true" /></template>
            </Button>
            <Button
              v-else
              label="Putuskan koneksi"
              severity="danger"
              text
              size="small"
              :loading="disconnectMut.isPending.value"
              @click="onDisconnect"
            >
              <template #icon><PhSignOut class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>

          <Button label="Simpan pengaturan" size="small" :loading="saveMut.isPending.value" @click="onSave">
            <template #icon><PhPlug class="size-4" aria-hidden="true" /></template>
          </Button>
        </div>

        <div
          v-if="statusQuery.data.value?.state === 'qr_ready' && qrDataUrl"
          class="flex flex-col items-center gap-3 rounded-card border border-border bg-surface-muted p-4 text-center"
        >
          <p class="text-label text-ink">Scan QR Code ini dari WhatsApp nomor bot</p>
          <div class="rounded-card bg-white p-3">
            <img :src="qrDataUrl" alt="QR Code pairing WhatsApp Bot Serein" class="size-60" />
          </div>
          <p class="text-caption text-secondary">
            Buka WhatsApp di HP nomor bot → <strong>Perangkat tertaut</strong> → <strong>Tautkan perangkat</strong>. Status akan diperbarui otomatis.
          </p>
        </div>
      </div>
    </template>
  </Card>
</template>
