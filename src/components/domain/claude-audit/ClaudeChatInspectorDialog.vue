<script setup lang="ts">
import {
  PhArrowSquareOut,
  PhArrowsLeftRight,
  PhCaretDown,
  PhCaretUp,
  PhChatText,
  PhCheck,
  PhClock,
  PhCopy,
  PhHeadCircuit,
  PhPaperclip,
  PhRobot,
  PhTerminalWindow,
} from '@phosphor-icons/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Popover from 'primevue/popover'
import SelectButton from 'primevue/selectbutton'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import ToggleSwitch from 'primevue/toggleswitch'
import { computed, ref, useTemplateRef, watch } from 'vue'

import { useSetClaudeReviewedMutation } from '@/composables/claude-audit/useClaudeAuditMutations'
import { useClaudeAuditConversationDetailQuery } from '@/composables/claude-audit/useClaudeAuditQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { usePermission } from '@/composables/common/usePermission'
import type { ClaudeFinding, ClaudeMessage } from '@/types/claude-audit'

import ClaudeRiskTag from './ClaudeRiskTag.vue'

const props = defineProps<{
  convUuid: string | null
}>()

const emit = defineEmits<{
  'update:convUuid': [value: string | null]
}>()

const toast = useAppToast()
const { can } = usePermission()
const canWrite = computed(() => can('finance.write'))

const visible = computed({
  get: () => Boolean(props.convUuid),
  set: (val: boolean) => {
    if (!val) emit('update:convUuid', null)
  },
})

const detailQuery = useClaudeAuditConversationDetailQuery(() => props.convUuid)
const reviewMut = useSetClaudeReviewedMutation()

const conv = computed(() => detailQuery.data.value ?? null)
const filterMode = ref<'flagged' | 'all'>('all')
const expandedTools = ref<Record<string, boolean>>({})
const maskTitleInEvidence = ref(false)
const evidencePopover = useTemplateRef<InstanceType<typeof Popover>>('evidencePopover')

watch(
  () => conv.value?.conv_uuid,
  () => {
    expandedTools.value = {}
    filterMode.value = (conv.value?.findings.length ?? 0) > 0 ? 'flagged' : 'all'
  },
)

const relatedIndices = computed<Set<number>>(() => {
  const set = new Set<number>()
  const msgs = conv.value?.messages ?? []
  msgs.forEach((m, idx) => {
    if (m.findings.length > 0) {
      set.add(idx)
      if (m.sender === 'human' && idx + 1 < msgs.length) set.add(idx + 1)
      if (m.sender === 'assistant' && idx - 1 >= 0) set.add(idx - 1)
    }
  })
  return set
})

const filterOptions = computed(() => [
  { label: `Bagian Bermasalah (${relatedIndices.value.size})`, value: 'flagged' as const },
  { label: `Urutan Lengkap (${conv.value?.messages.length ?? 0})`, value: 'all' as const },
])

const visibleMessages = computed<Array<{ msg: ClaudeMessage; index: number }>>(() => {
  const msgs = conv.value?.messages ?? []
  const mapped = msgs.map((msg, index) => ({ msg, index }))
  if (filterMode.value === 'flagged' && relatedIndices.value.size > 0) {
    return mapped.filter(({ index }) => relatedIndices.value.has(index))
  }
  return mapped
})

const overlapFindings = computed<ClaudeFinding[]>(() =>
  (conv.value?.findings ?? []).filter(
    (f) => f.category === 'CONCURRENT_SESSION' && (f.related_turns?.length ?? 0) > 0,
  ),
)

const primaryEvidenceText = computed(() => {
  const first = conv.value?.findings.find((f) => f.evidence_text || f.evidence_masked_text)
  if (!first) return ''
  return maskTitleInEvidence.value
    ? (first.evidence_masked_text ?? first.evidence_text ?? '')
    : (first.evidence_text ?? '')
})

const ownerInitials = computed(() => {
  const name = conv.value?.owner_name?.trim() ?? ''
  return (
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('') || 'M'
  )
})

function toggleTool(key: string) {
  expandedTools.value[key] = !expandedTools.value[key]
}

function formatExactWib(iso: string): string {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) return iso
  return new Date(ms).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

async function copyEvidence() {
  if (!primaryEvidenceText.value) return
  try {
    await navigator.clipboard.writeText(primaryEvidenceText.value)
    toast.success('Bukti teguran disalin ke clipboard')
    evidencePopover.value?.hide()
  } catch {
    toast.error('Gagal menyalin teks ke clipboard')
  }
}

async function toggleReviewed() {
  if (!conv.value) return
  try {
    const next = !conv.value.reviewed
    await reviewMut.mutateAsync({ uuid: conv.value.conv_uuid, reviewed: next })
    toast.success(next ? 'Percakapan ditandai selesai ditinjau' : 'Status tinjauan dibuka kembali')
  } catch (err) {
    toast.error('Gagal mengubah status tinjauan', err instanceof Error ? err.message : undefined)
  }
}

function messageBubbleClass(msg: ClaudeMessage) {
  const indent = msg.sender === 'assistant' ? 'sm:ml-8' : ''
  if (msg.findings.some((f) => f.level === 'DANGER')) {
    return `${indent} rounded-card border border-expense bg-expense-soft p-4`
  }
  if (msg.findings.some((f) => f.level === 'WARNING')) {
    return `${indent} rounded-card border border-warning bg-warning-soft p-4`
  }
  return msg.sender === 'human'
    ? `${indent} rounded-card border border-border-strong bg-surface-muted p-4`
    : `${indent} rounded-card border border-border bg-surface p-4`
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    maximizable
    dismissable-mask
    header="Transkrip & Inspeksi Percakapan"
    class="w-full max-w-4xl"
  >
    <div v-if="detailQuery.isLoading.value" class="flex flex-col gap-3 py-4">
      <Skeleton height="4rem" />
      <Skeleton height="8rem" />
      <Skeleton height="8rem" />
    </div>

    <div v-else-if="conv" class="flex flex-col gap-4">
      <div class="flex flex-col gap-3 rounded-card border border-border bg-surface-muted p-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <ClaudeRiskTag :risk="conv.risk_level" />
              <Tag v-if="conv.is_new_in_latest" value="Chat Baru" severity="info" />
              <h2 class="text-h2 font-semibold text-ink">{{ conv.name }}</h2>
            </div>

            <div class="mt-2 flex flex-wrap items-center gap-2 text-caption text-secondary">
              <span class="font-semibold text-ink">{{ conv.owner_name }}</span>
              <span>({{ conv.owner_email }})</span>
              <span>·</span>
              <span class="num inline-flex items-center gap-1 font-mono">
                <PhClock class="size-3.5 text-tertiary" aria-hidden="true" />
                {{ formatExactWib(conv.created_at) }} → {{ formatExactWib(conv.updated_at) }} WIB
              </span>
              <span>·</span>
              <span class="num font-mono">{{ conv.message_count }} pesan</span>
              <span>·</span>
              <span class="num font-mono">~{{ conv.estimated_tokens.toLocaleString('id-ID') }} token</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button
              v-if="primaryEvidenceText"
              severity="secondary"
              outlined
              size="small"
              label="Bukti Teguran"
              @click="evidencePopover?.toggle($event)"
            >
              <template #icon><PhChatText class="size-4" aria-hidden="true" /></template>
            </Button>

            <Button
              v-if="canWrite"
              :severity="conv.reviewed ? 'success' : 'secondary'"
              :outlined="!conv.reviewed"
              size="small"
              :label="conv.reviewed ? 'Sudah Ditinjau' : 'Tandai Selesai'"
              :loading="reviewMut.isPending.value"
              @click="toggleReviewed"
            >
              <template #icon><PhCheck class="size-4" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>

        <div
          v-if="conv.findings.length > 0 && relatedIndices.size > 0"
          class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"
        >
          <span class="text-caption text-secondary">
            Menampilkan {{ visibleMessages.length }} dari {{ conv.messages.length }} pesan dalam urutan kronologis WIB.
          </span>
          <SelectButton
            v-model="filterMode"
            :options="filterOptions"
            option-label="label"
            option-value="value"
            :allow-empty="false"
            size="small"
            aria-label="Mode tampilan pesan"
          />
        </div>
      </div>

      <Popover ref="evidencePopover">
        <div class="flex w-96 max-w-full flex-col gap-3">
          <span class="text-label font-semibold text-ink">Generator Bukti Teguran WA / Telegram</span>
          <div class="flex items-center justify-between gap-2 rounded-control border border-border bg-surface-muted px-3 py-2">
            <label for="mask-ev-title" class="text-caption text-secondary">Samarkan judul percakapan</label>
            <ToggleSwitch v-model="maskTitleInEvidence" input-id="mask-ev-title" />
          </div>
          <Textarea :model-value="primaryEvidenceText" rows="6" readonly fluid class="font-mono text-caption" />
          <div class="flex justify-end">
            <Button size="small" label="Salin Teks Teguran" @click="copyEvidence">
              <template #icon><PhCopy class="size-3.5" aria-hidden="true" /></template>
            </Button>
          </div>
        </div>
      </Popover>

      <div
        v-if="overlapFindings.length > 0"
        class="flex flex-col gap-3 rounded-card border border-warning bg-warning-soft p-4"
      >
        <div v-for="f in overlapFindings" :key="f.id" class="flex flex-col gap-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-start gap-2">
              <PhArrowsLeftRight class="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
              <div>
                <p class="text-label font-semibold text-warning">{{ f.title }}</p>
                <p class="text-caption text-secondary">
                  Urutan detik pengiriman pesan di bawah membuktikan 2 room digunakan selang-seling secara bersamaan:
                </p>
              </div>
            </div>
            <Button
              v-if="f.related_conversation_uuid"
              severity="secondary"
              outlined
              size="small"
              label="Buka Room Sebelah"
              @click="emit('update:convUuid', f.related_conversation_uuid)"
            >
              <template #icon><PhArrowSquareOut class="size-3.5" aria-hidden="true" /></template>
            </Button>
          </div>

          <div class="flex flex-col gap-1.5">
            <div
              v-for="turn in f.related_turns"
              :key="`${turn.conv_uuid}-${turn.msg_uuid}`"
              :class="[
                'flex flex-col justify-between gap-1 rounded-control border px-3 py-2 sm:flex-row sm:items-center',
                turn.is_current_conv ? 'border-border bg-surface text-ink' : 'border-warning bg-canvas text-ink',
              ]"
            >
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <Tag
                    :severity="turn.is_current_conv ? 'secondary' : 'warn'"
                    :value="turn.is_current_conv ? `Room Ini · ${turn.conv_name}` : `Room Sebelah · ${turn.conv_name}`"
                  />
                  <span class="font-mono text-caption text-tertiary">
                    {{ turn.sender === 'human' ? 'Prompt Member' : 'Balasan Claude' }}
                  </span>
                </div>
                <p class="mt-1 truncate text-caption text-secondary">{{ turn.text }}</p>
              </div>
              <span class="num shrink-0 font-mono text-caption text-tertiary">{{ formatExactWib(turn.created_at) }} WIB</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="visibleMessages.length === 0" class="py-10 text-center text-label text-tertiary">
        Percakapan ini tidak menyimpan teks pesan di file ekspor JSON.
      </div>

      <div v-else class="flex flex-col gap-3">
        <article v-for="{ msg, index } in visibleMessages" :key="msg.uuid" :class="messageBubbleClass(msg)">
          <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <div class="flex items-center gap-2">
              <Avatar
                v-if="msg.sender === 'human'"
                :label="ownerInitials"
                shape="circle"
                class="size-6 bg-accent-soft text-caption font-semibold text-accent-ink"
              />
              <span
                v-else
                class="flex size-6 items-center justify-center rounded-full border border-border bg-surface-muted text-tertiary"
              >
                <PhRobot class="size-3.5" aria-hidden="true" />
              </span>

              <span class="text-label font-semibold text-ink">
                {{ msg.sender === 'human' ? conv.owner_name : 'Claude AI' }}
              </span>
              <Tag
                :severity="msg.sender === 'human' ? 'contrast' : 'secondary'"
                :value="msg.sender === 'human' ? 'Prompt Member' : 'Balasan AI'"
              />
              <span class="num font-mono text-caption text-tertiary">#{{ index + 1 }}</span>
            </div>
            <span class="num font-mono text-caption text-tertiary">{{ formatExactWib(msg.created_at) }} WIB</span>
          </div>

          <div v-if="msg.findings.length > 0" class="mb-3 flex flex-col gap-2">
            <div
              v-for="f in msg.findings"
              :key="f.id"
              class="rounded-control border border-border-strong bg-canvas px-3 py-2"
            >
              <p :class="['text-caption font-semibold', f.level === 'DANGER' ? 'text-expense' : 'text-warning']">
                {{ f.title }}
              </p>
              <p class="mt-0.5 text-caption text-secondary">{{ f.description }}</p>
            </div>
          </div>

          <div
            v-if="msg.thinking_summaries.length > 0"
            class="mb-2.5 rounded-control border border-border bg-canvas px-3 py-2"
          >
            <div class="flex items-center gap-1.5 font-mono text-caption text-tertiary">
              <PhHeadCircuit class="size-3.5" aria-hidden="true" />
              <span>Ringkasan Penalaran AI ({{ msg.thinking_summaries.length }})</span>
            </div>
            <ul class="mt-1 list-disc pl-5 text-caption text-secondary">
              <li v-for="(ts, ti) in msg.thinking_summaries" :key="ti">{{ ts }}</li>
            </ul>
          </div>

          <div v-if="msg.tool_calls.length > 0" class="mb-2.5 flex flex-col gap-1.5">
            <div v-for="(tc, tci) in msg.tool_calls" :key="tci" class="flex flex-col gap-1.5">
              <div class="flex">
                <Button
                  severity="secondary"
                  outlined
                  size="small"
                  class="font-mono text-caption"
                  @click="toggleTool(`${msg.uuid}-${tci}`)"
                >
                  <PhTerminalWindow class="size-3.5 text-tertiary" aria-hidden="true" />
                  <span class="font-semibold">{{ tc.name }}</span>
                  <span v-if="tc.detail" class="max-w-xs truncate text-secondary">· {{ tc.detail }}</span>
                  <component
                    :is="expandedTools[`${msg.uuid}-${tci}`] ? PhCaretUp : PhCaretDown"
                    class="size-3.5 text-tertiary"
                    aria-hidden="true"
                  />
                </Button>
              </div>
              <div
                v-if="expandedTools[`${msg.uuid}-${tci}`]"
                class="flex flex-col gap-2 rounded-control border border-border bg-canvas p-3 font-mono text-caption"
              >
                <div v-if="tc.full_input">
                  <p class="mb-1 uppercase text-tertiary">Input Payload</p>
                  <pre class="max-h-56 overflow-auto whitespace-pre-wrap break-words text-secondary">{{ tc.full_input }}</pre>
                </div>
                <div v-if="tc.result_text" class="border-t border-border pt-2">
                  <p class="mb-1 uppercase text-tertiary">Output Tool</p>
                  <pre class="max-h-56 overflow-auto whitespace-pre-wrap break-words text-tertiary">{{ tc.result_text }}</pre>
                </div>
              </div>
            </div>
          </div>

          <p v-if="msg.text" class="whitespace-pre-wrap break-words text-body leading-relaxed text-ink">{{ msg.text }}</p>
          <p v-else class="font-mono text-caption italic text-tertiary">
            [Konten teks kosong pada ekspor JSON, hanya menyimpan timestamp{{ msg.attachments.length ? ' & lampiran' : '' }}]
          </p>

          <div v-if="msg.attachments.length > 0" class="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
            <Tag v-for="(att, ai) in msg.attachments" :key="ai" severity="secondary" class="font-mono">
              <span class="inline-flex items-center gap-1">
                <PhPaperclip class="size-3" aria-hidden="true" />
                {{ att }}
              </span>
            </Tag>
          </div>
        </article>
      </div>
    </div>
  </Dialog>
</template>
