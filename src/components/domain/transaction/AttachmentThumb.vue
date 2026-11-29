<script setup lang="ts">
import { PhFileText, PhTrash } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Image from 'primevue/image'
import { computed, onUnmounted, ref, watch } from 'vue'

import { useAppToast } from '@/composables/common/useAppToast'
import { transactionService } from '@/services/transaction.service'
import type { Attachment } from '@/types/transaction'

const props = withDefaults(defineProps<{ attachment: Attachment; removable?: boolean }>(), { removable: false })
const emit = defineEmits<{ remove: [] }>()
const toast = useAppToast()

const isImage = computed(() => props.attachment.mime.startsWith('image/'))
const thumbSrc = ref('')
const fullSrc = ref('')
const createdUrls: string[] = []

function trackUrl(url: string): string {
  createdUrls.push(url)
  return url
}

onUnmounted(() => {
  createdUrls.forEach((url) => URL.revokeObjectURL(url))
})

watch(
  () => props.attachment,
  async (att) => {
    if (!isImage.value) return
    const thumbTarget = att.thumbnail_url || att.content_url
    if (thumbTarget && thumbTarget !== '#') {
      if (thumbTarget.startsWith('blob:') || thumbTarget.startsWith('http')) {
        thumbSrc.value = thumbTarget
      } else {
        try {
          thumbSrc.value = trackUrl(await transactionService.fetchContentBlobUrl(thumbTarget))
        } catch {
          thumbSrc.value = ''
        }
      }
    }
    if (att.content_url && att.content_url !== '#') {
      if (att.content_url === thumbTarget && thumbSrc.value) {
        fullSrc.value = thumbSrc.value
      } else if (att.content_url.startsWith('blob:') || att.content_url.startsWith('http')) {
        fullSrc.value = att.content_url
      } else {
        try {
          fullSrc.value = trackUrl(await transactionService.fetchContentBlobUrl(att.content_url))
        } catch {
          fullSrc.value = thumbSrc.value
        }
      }
    }
  },
  { immediate: true },
)

async function download() {
  try {
    const target = props.attachment.content_url
    if (target && target !== '#') {
      const url = target.startsWith('blob:') || target.startsWith('http')
        ? target
        : trackUrl(await transactionService.fetchContentBlobUrl(target))
      const a = document.createElement('a')
      a.href = url
      a.download = props.attachment.filename
      a.click()
    }
  } catch (err) {
    toast.error('Gagal mengunduh lampiran', err instanceof Error ? err.message : undefined)
  }
}
</script>

<template>
  <div class="group relative size-24 overflow-hidden rounded-control border border-border bg-surface-muted">
    <template v-if="isImage && thumbSrc">
      <Image
        :src="thumbSrc"
        preview
        :alt="attachment.filename"
        :pt="{ image: { class: 'size-24 object-cover' } }"
      >
        <template #original="{ previewCallback }">
          <img :src="fullSrc || thumbSrc" :alt="attachment.filename" class="max-h-screen max-w-full" @click="previewCallback" />
        </template>
      </Image>
    </template>
    <a
      v-else
      href="#"
      class="flex size-full flex-col items-center justify-center gap-1 p-2 text-center"
      :aria-label="`Unduh ${attachment.filename}`"
      @click.prevent="download"
    >
      <PhFileText class="size-6 text-tertiary" aria-hidden="true" />
      <span class="line-clamp-2 text-caption text-secondary">{{ attachment.filename }}</span>
    </a>
    <Button
      v-if="removable"
      severity="secondary"
      size="small"
      rounded
      class="absolute right-1 top-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
      :aria-label="`Hapus ${attachment.filename}`"
      @click="emit('remove')"
    >
      <template #icon><PhTrash class="size-3.5" aria-hidden="true" /></template>
    </Button>
  </div>
</template>
