<script setup lang="ts">
import { PhBriefcase, PhStack, PhUser } from '@phosphor-icons/vue'
import Tag from 'primevue/tag'
import { computed } from 'vue'

import { useBusinessOptions } from '@/composables/business/useBusinessQueries'
import type { Account } from '@/types/account'

/** Tanda pemakaian akun pada mode rekening terpisah. */
const props = defineProps<{ account: Pick<Account, 'usage_scope' | 'business_id'> }>()

const { businesses } = useBusinessOptions()

const meta = computed(() => {
  const a = props.account
  if (a.usage_scope === 'personal') return { label: 'Pribadi', icon: PhUser, severity: undefined }
  if (a.usage_scope === 'business') {
    const biz = a.business_id ? businesses.value.find((b) => b.id === a.business_id) : null
    const label = a.business_id ? (biz?.name ?? 'Bisnis') : 'Semua bisnis'
    return { label, icon: PhBriefcase, severity: 'contrast' as const }
  }
  return { label: 'Semua workspace', icon: PhStack, severity: 'secondary' as const }
})
</script>

<template>
  <Tag :severity="meta.severity" class="max-w-full">
    <span class="flex min-w-0 items-center gap-1">
      <component :is="meta.icon" class="size-3 shrink-0" aria-hidden="true" />
      <span class="truncate">{{ meta.label }}</span>
    </span>
  </Tag>
</template>
