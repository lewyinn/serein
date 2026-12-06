<script setup lang="ts">
import { PhFloppyDisk, PhPlus, PhSparkle, PhTrash, PhX } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import FileUpload, { type FileUploadUploaderEvent } from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, watch } from 'vue'

import {
  useClearClaudeAuditMutation,
  useImportClaudeAuditMutation,
  useLoadClaudeDemoMutation,
  useUpdateClaudeRulesMutation,
} from '@/composables/claude-audit/useClaudeAuditMutations'
import { useClaudeAuditOverviewQuery } from '@/composables/claude-audit/useClaudeAuditQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePageHeader } from '@/composables/common/usePageHeader'
import { usePermission } from '@/composables/common/usePermission'
import { formatDateTime } from '@/lib/dates'

usePageHeader('Impor & Aturan Deteksi', 'Unggah ekspor data Claude, lihat riwayat impor, dan atur kapan percakapan ditandai berisiko')

const exportFiles: Array<{ name: string; title: string; detail: string; tag: string; severity: 'info' | 'secondary' }> = [
  {
    name: 'conversations.json',
    title: 'Isi percakapan',
    detail: 'Semua chat beserta pesannya. Inilah yang diperiksa, jadi tanpa berkas ini tidak ada yang bisa diaudit.',
    tag: 'Utama',
    severity: 'info',
  },
  {
    name: 'users.json',
    title: 'Daftar member',
    detail: 'Nama dan email tiap akun, dipakai untuk mencocokkan pemilik percakapan.',
    tag: 'Disarankan',
    severity: 'secondary',
  },
  {
    name: 'projects.json',
    title: 'Project',
    detail: 'Instruksi dan status berbagi tiap project, ikut dipindai bila ada.',
    tag: 'Opsional',
    severity: 'secondary',
  },
]

const toast = useAppToast()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))
const canManage = computed(() => can('settings.manage'))

const overviewQuery = useClaudeAuditOverviewQuery()
const importMut = useImportClaudeAuditMutation()
const demoMut = useLoadClaudeDemoMutation()
const clearMut = useClearClaudeAuditMutation()
const rulesMut = useUpdateClaudeRulesMutation()

const overlapMinutes = ref<number | null>(3)
const nonstopHours = ref<number | null>(18)
const burstRate = ref<number | null>(6)
const heavyQuotaSharePct = ref<number | null>(45)
const heavyMinTokens = ref<number | null>(20000)
const codingFpGuard = ref(true)
const secretScanner = ref(true)
const keywords = ref<string[]>([])
const newKeyword = ref('')
const confirmClearOpen = ref(false)

watch(
  () => overviewQuery.data.value?.rules,
  (r) => {
    if (!r) return
    overlapMinutes.value = r.overlap_window_minutes
    nonstopHours.value = r.nonstop_hours_threshold
    burstRate.value = r.burst_prompts_per_minute
    heavyQuotaSharePct.value = r.heavy_quota_share_pct
    heavyMinTokens.value = r.heavy_min_tokens
    codingFpGuard.value = r.enable_coding_fp_guard
    secretScanner.value = r.enable_secret_scanner
    keywords.value = [...r.custom_danger_keywords]
  },
  { immediate: true },
)

function addKeyword() {
  const trimmed = newKeyword.value.trim()
  if (!trimmed) return
  if (!keywords.value.some((k) => k.toLowerCase() === trimmed.toLowerCase())) {
    keywords.value = [...keywords.value, trimmed]
  }
  newKeyword.value = ''
}

function removeKeyword(kw: string) {
  keywords.value = keywords.value.filter((k) => k !== kw)
}

async function onUpload(event: FileUploadUploaderEvent) {
  const files = Array.isArray(event.files) ? event.files : [event.files]
  if (!files.length) return
  try {
    const res = await importMut.mutateAsync(files)
    toast.success(
      `Impor selesai: ${res.conversations_count} percakapan (+${res.new_conversations_count} baru, ${res.new_danger_count} Danger baru)`,
    )
  } catch (err) {
    toast.error('Gagal mengimpor berkas ekspor', err instanceof Error ? err.message : undefined)
  }
}

async function handleLoadDemo() {
  try {
    const res = await demoMut.mutateAsync()
    toast.success(`Data contoh dimuat (${res.conversations_count} percakapan)`)
  } catch (err) {
    toast.error('Gagal memuat data contoh', err instanceof Error ? err.message : undefined)
  }
}

async function handleClearData() {
  try {
    await clearMut.mutateAsync()
    confirmClearOpen.value = false
    toast.success('Seluruh data Audit AI pada workspace ini telah dikosongkan')
  } catch (err) {
    toast.error('Gagal mengosongkan data', err instanceof Error ? err.message : undefined)
  }
}

async function saveRules() {
  try {
    await rulesMut.mutateAsync({
      overlap_window_minutes: Math.max(1, Math.min(60, overlapMinutes.value ?? 3)),
      nonstop_hours_threshold: Math.max(6, Math.min(24, nonstopHours.value ?? 18)),
      burst_prompts_per_minute: Math.max(3, Math.min(60, burstRate.value ?? 6)),
      heavy_quota_share_pct: Math.max(25, Math.min(95, heavyQuotaSharePct.value ?? 45)),
      heavy_min_tokens: Math.max(1000, Math.min(5000000, heavyMinTokens.value ?? 20000)),
      enable_coding_fp_guard: codingFpGuard.value,
      enable_secret_scanner: secretScanner.value,
      custom_danger_keywords: keywords.value,
    })
    toast.success('Aturan disimpan. Semua percakapan sudah diperiksa ulang')
  } catch (err) {
    toast.error('Gagal menyimpan aturan', err instanceof Error ? err.message : undefined)
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <Card>
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-h2 font-semibold text-ink">Unggah Ekspor Data Claude</h2>
            <p class="mt-0.5 text-caption font-normal text-secondary">
              Minta ekspor data dari pengaturan organisasi Claude Team, unduh berkasnya, lalu unggah di sini.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button
              v-if="canWrite"
              size="small"
              severity="secondary"
              outlined
              label="Muat Data Contoh"
              :loading="demoMut.isPending.value"
              @click="handleLoadDemo"
            >
              <template #icon><PhSparkle class="size-4" aria-hidden="true" /></template>
            </Button>
            <Button
              v-if="canManage && overviewQuery.data.value?.has_data"
              size="small"
              severity="danger"
              outlined
              label="Kosongkan Data"
              @click="confirmClearOpen = true"
            >
              <template #icon><PhTrash class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>
      </template>

      <template #content>
        <div class="flex flex-col gap-4">
          <div class="grid gap-3 lg:grid-cols-2">
            <section class="flex flex-col gap-2 rounded-control border border-border bg-surface-muted p-4">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-label font-semibold text-ink">Cara 1: unggah ZIP apa adanya</h3>
                <Tag value="Paling mudah" severity="success" />
              </div>
              <p class="text-caption text-secondary">
                Claude mengirim ekspor sebagai satu atau beberapa berkas ZIP, misalnya
                <code>light_metadata-000.zip</code> (daftar member) dan <code>conversations-000.zip</code> (isi
                percakapan). Pilih semua ZIP itu sekaligus. Tidak perlu diekstrak, Serein membaca sendiri isinya.
              </p>
            </section>

            <section class="flex flex-col gap-2 rounded-control border border-border bg-surface-muted p-4">
              <h3 class="text-label font-semibold text-ink">Cara 2: unggah JSON yang sudah diekstrak</h3>
              <ul class="flex flex-col gap-2">
                <li v-for="f in exportFiles" :key="f.name" class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p class="text-caption text-ink">
                      <code class="font-semibold">{{ f.name }}</code> · {{ f.title }}
                    </p>
                    <p class="text-caption text-secondary">{{ f.detail }}</p>
                  </div>
                  <Tag :value="f.tag" :severity="f.severity" class="shrink-0" />
                </li>
              </ul>
            </section>
          </div>

          <ul class="flex list-disc flex-col gap-1 pl-5 text-caption text-secondary">
            <li>
              Impor ulang aman. Data lama tidak terhapus: percakapan baru ditambahkan, percakapan yang berlanjut
              diperbarui, dan status tinjauan Anda tetap tersimpan.
            </li>
            <li>
              Bila <code>users.json</code> ikut diunggah, percakapan dari akun yang sudah tidak ada di daftar member
              dilewati. Tanpa berkas itu, nama pemilik diambil dari impor sebelumnya.
            </li>
            <li>Nama berkas boleh berbeda karena isinya dikenali otomatis. Batas ukuran 128 MB per berkas.</li>
          </ul>

          <FileUpload
            v-if="canWrite"
            name="files"
            multiple
            accept=".zip,.json"
            :max-file-size="134217728"
            custom-upload
            choose-label="Pilih Berkas"
            upload-label="Unggah & Periksa"
            cancel-label="Bersihkan"
            @uploader="onUpload"
          >
            <template #empty>
              <p class="py-4 text-center text-label text-secondary">
                Seret berkas ZIP atau JSON ke sini, atau klik <strong>Pilih Berkas</strong>. Boleh lebih dari satu
                berkas sekaligus. Setelah itu klik <strong>Unggah & Periksa</strong>.
              </p>
            </template>
          </FileUpload>
        </div>
      </template>
    </Card>

    <Card v-if="(overviewQuery.data.value?.recent_imports.length ?? 0) > 0">
      <template #title>
        <div>
          <h2 class="text-h2 font-semibold text-ink">Riwayat Impor</h2>
          <p class="mt-0.5 text-caption font-normal text-secondary">
            Tiap unggahan dicatat beserta apa yang berubah dibanding impor sebelumnya. Skor Ban-Shield bernilai 0–100:
            makin tinggi, makin kecil risiko akun diblokir.
          </p>
        </div>
      </template>
      <template #content>
        <DataTable :value="overviewQuery.data.value?.recent_imports ?? []" data-key="id">
          <Column header="Waktu">
            <template #body="{ data: imp }">
              <span class="num font-mono text-caption text-secondary">{{ formatDateTime(imp.created_at) }}</span>
            </template>
          </Column>
          <Column header="Berkas" field="source_label" />
          <Column header="Member">
            <template #body="{ data: imp }">
              <span class="num font-mono">{{ imp.members_count }}</span>
            </template>
          </Column>
          <Column header="Percakapan">
            <template #body="{ data: imp }">
              <span class="num font-mono">{{ imp.conversations_count }}</span>
            </template>
          </Column>
          <Column header="Perubahan">
            <template #body="{ data: imp }">
              <div class="flex flex-wrap items-center gap-1.5">
                <Tag severity="info" :value="`${imp.new_conversations_count} baru`" class="font-mono" />
                <Tag v-if="imp.updated_conversations_count > 0" severity="secondary" :value="`${imp.updated_conversations_count} berlanjut`" class="font-mono" />
              </div>
            </template>
          </Column>
          <Column header="Temuan Baru">
            <template #body="{ data: imp }">
              <span class="num font-mono text-caption">
                <strong class="text-expense">{{ imp.new_danger_count }} Danger</strong> ·
                <strong class="text-warning">{{ imp.new_warning_count }} Warning</strong>
              </span>
            </template>
          </Column>
          <Column header="Skor Ban-Shield">
            <template #body="{ data: imp }">
              <span class="num font-mono font-semibold text-ink">{{ imp.ban_shield_score }}/100</span>
            </template>
          </Column>
        </DataTable>
      </template>
    </Card>

    <Card>
      <template #title>
        <div>
          <h2 class="text-h2 font-semibold text-ink">Aturan Deteksi</h2>
          <p class="mt-0.5 text-caption font-normal text-secondary">
            Atur kapan sebuah percakapan ditandai Warning atau Danger. Setelah disimpan, semua percakapan yang sudah
            diimpor diperiksa ulang dengan aturan baru.
          </p>
        </div>
      </template>
      <template #content>
        <form class="flex flex-col gap-5" @submit.prevent="saveRules">
          <div class="grid gap-4 md:grid-cols-3">
            <div class="flex flex-col gap-1.5">
              <label for="rl-overlap" class="text-label font-medium text-ink">Selang waktu sharing akun</label>
              <InputNumber id="rl-overlap" v-model="overlapMinutes" :min="1" :max="60" suffix=" menit" show-buttons fluid />
              <p class="text-caption text-tertiary">
                Bila satu akun mengirim prompt di dua percakapan berbeda secara bergantian dalam selang ini, akun
                dianggap dipakai lebih dari satu orang. Bawaan 3 menit.
              </p>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="rl-nonstop" class="text-label font-medium text-ink">Batas jam aktif per hari</label>
              <InputNumber id="rl-nonstop" v-model="nonstopHours" :min="6" :max="24" suffix=" jam" show-buttons fluid />
              <p class="text-caption text-tertiary">
                Warning bila satu akun aktif di sebanyak ini jam berbeda dalam satu hari (WIB), karena satu orang
                jarang aktif selama itu. Bawaan 18 jam.
              </p>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="rl-burst" class="text-label font-medium text-ink">Batas prompt per menit</label>
              <InputNumber id="rl-burst" v-model="burstRate" :min="3" :max="60" suffix=" prompt" show-buttons fluid />
              <p class="text-caption text-tertiary">
                Warning bila satu akun mengirim sebanyak ini prompt dalam 60 detik, tanda dipakai bot atau skrip.
                Bawaan 6 prompt.
              </p>
            </div>
          </div>

          <div class="grid gap-4 border-t border-border pt-4 md:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <label for="rl-heavy-pct" class="text-label font-medium text-ink">Ambang kuota tinggi per member</label>
              <InputNumber
                id="rl-heavy-pct"
                v-model="heavyQuotaSharePct"
                :min="25"
                :max="95"
                suffix="%"
                show-buttons
                fluid
              />
              <p class="text-caption text-tertiary">
                Menandai member dengan badge <strong>Kuota Tinggi</strong> (bukan pelanggaran keamanan) bila porsi
                estimasi tokennya mencapai batas ini. Pada tim 2–3 orang, ambang otomatis menyesuaikan minimal
                rata-rata + 20%. Bawaan 45%.
              </p>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="rl-heavy-tokens" class="text-label font-medium text-ink">Minimum estimasi token kuota tinggi</label>
              <InputNumber
                id="rl-heavy-tokens"
                v-model="heavyMinTokens"
                :min="1000"
                :max="5000000"
                :step="5000"
                suffix=" token"
                show-buttons
                fluid
              />
              <p class="text-caption text-tertiary">
                Badge Kuota Tinggi baru muncul bila estimasi token member melewati batas ini, agar tidak muncul saat
                total pemakaian tim masih kecil. Bawaan 20.000 token.
              </p>
            </div>
          </div>

          <div class="grid gap-3 md:grid-cols-2">
            <div class="flex items-start justify-between gap-3 rounded-control border border-border bg-surface-muted p-3.5">
              <div>
                <label for="rl-fp" class="cursor-pointer text-label font-semibold text-ink">
                  Longgarkan untuk diskusi keamanan
                </label>
                <p class="mt-0.5 text-caption text-secondary">
                  Prompt soal celah keamanan yang tujuannya memperbaiki bug atau mencegah serangan ditandai Warning,
                  bukan Danger. Cocok untuk tim developer supaya tidak banyak alarm palsu.
                </p>
              </div>
              <ToggleSwitch v-model="codingFpGuard" input-id="rl-fp" class="shrink-0" />
            </div>

            <div class="flex items-start justify-between gap-3 rounded-control border border-border bg-surface-muted p-3.5">
              <div>
                <label for="rl-dlp" class="cursor-pointer text-label font-semibold text-ink">
                  Pindai kredensial yang bocor
                </label>
                <p class="mt-0.5 text-caption text-secondary">
                  Menandai API key, token GitHub/AWS, password database, dan isi <code>.env</code> yang ditempel ke chat
                  atau project. Nilainya disamarkan menjadi <code>&lt;REDACTED&gt;</code> di tampilan.
                </p>
              </div>
              <ToggleSwitch v-model="secretScanner" input-id="rl-dlp" class="shrink-0" />
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <label for="rl-kw" class="text-label font-medium text-ink">Kata kunci terlarang</label>
            <p class="text-caption text-tertiary">
              Prompt yang memuat salah satu kata di bawah langsung ditandai Danger. Huruf besar dan kecil dianggap sama.
            </p>
            <div class="flex gap-2">
              <InputText
                id="rl-kw"
                v-model="newKeyword"
                placeholder="Contoh: carding, slot gacor, scrape kontak…"
                fluid
                @keydown.enter.prevent="addKeyword"
              />
              <Button type="button" severity="secondary" outlined label="Tambah" @click="addKeyword">
                <template #icon><PhPlus class="size-4" aria-hidden="true" /></template>
              </Button>
            </div>
            <div v-if="keywords.length > 0" class="flex flex-wrap gap-1.5 pt-1">
              <Tag v-for="kw in keywords" :key="kw" severity="danger" class="font-mono">
                <span class="inline-flex items-center gap-1.5">
                  {{ kw }}
                  <Button
                    type="button"
                    text
                    rounded
                    size="small"
                    severity="danger"
                    class="size-4 p-0"
                    :aria-label="`Hapus kata kunci ${kw}`"
                    @click="removeKeyword(kw)"
                  >
                    <template #icon><PhX class="size-3" aria-hidden="true" /></template>
                  </Button>
                </span>
              </Tag>
            </div>
          </div>

          <div v-if="canWrite" class="flex justify-end border-t border-border pt-3">
            <Button type="submit" label="Simpan & Periksa Ulang" :loading="rulesMut.isPending.value">
              <template #icon><PhFloppyDisk class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </form>
      </template>
    </Card>

    <Dialog v-model:visible="confirmClearOpen" modal header="Kosongkan Data Audit AI?" class="w-full max-w-md">
      <div class="flex flex-col gap-4">
        <p class="text-body text-secondary">
          Seluruh percakapan, member, project, artifact, dan riwayat impor pada workspace ini akan dihapus
          permanen. Catatan <strong>Langganan Klien</strong> di Serein tidak akan ikut terhapus.
        </p>
        <div class="flex justify-end gap-2">
          <Button severity="secondary" outlined label="Batal" @click="confirmClearOpen = false" />
          <Button severity="danger" label="Ya, Kosongkan" :loading="clearMut.isPending.value" @click="handleClearData" />
        </div>
      </div>
    </Dialog>
  </div>
</template>
