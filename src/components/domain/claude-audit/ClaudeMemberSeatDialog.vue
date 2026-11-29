<script setup lang="ts">
import { PhArrowSquareOut } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'

import { useUpdateClaudeMemberMutation } from '@/composables/claude-audit/useClaudeAuditMutations'
import { useAppToast } from '@/composables/common/useAppToast'
import { useSubscriptionsQuery } from '@/composables/subscription/useSubscriptionQueries'
import { formatRupiah } from '@/lib/money'
import type { ClaudeMember } from '@/types/claude-audit'

const props = defineProps<{
  member: ClaudeMember | null
}>()

const emit = defineEmits<{
  'update:member': [value: ClaudeMember | null]
}>()

const toast = useAppToast()
const subsQuery = useSubscriptionsQuery()
const updateMut = useUpdateClaudeMemberMutation()

const visible = computed({
  get: () => Boolean(props.member),
  set: (val: boolean) => {
    if (!val) emit('update:member', null)
  },
})

const customName = ref('')
const customEmail = ref('')
const subscriptionId = ref<string | null>(null)
const notes = ref('')

watch(
  () => props.member,
  (m) => {
    if (!m) return
    customName.value = m.custom_name || m.full_name
    customEmail.value = m.custom_email || m.email
    subscriptionId.value = m.subscription_id
    notes.value = m.notes ?? ''
  },
  { immediate: true },
)

const subOptions = computed(() =>
  (subsQuery.data.value ?? []).filter((s) => s.direction !== 'expense').map((s) => ({
    id: s.id,
    label: `${s.client_name} · ${s.name} (${formatRupiah(s.amount)})`,
  })),
)

async function save() {
  if (!props.member) return
  try {
    const trimmedName = customName.value.trim()
    const trimmedEmail = customEmail.value.trim()
    const updated = await updateMut.mutateAsync({
      uuid: props.member.account_uuid,
      payload: {
        custom_name: trimmedName === props.member.full_name ? '' : trimmedName,
        custom_email: trimmedEmail === props.member.email ? '' : trimmedEmail,
        subscription_id: subscriptionId.value,
        clear_sub_link: !subscriptionId.value,
        notes: notes.value.trim(),
      },
    })
    toast.success('Profil & tautan seat member disimpan')
    emit('update:member', updated)
    visible.value = false
  } catch (err) {
    toast.error('Gagal memperbarui member', err instanceof Error ? err.message : undefined)
  }
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    dismissable-mask
    header="Kelola Profil Member & Tautan Seat"
    class="w-full max-w-lg"
  >
    <form v-if="member" class="flex flex-col gap-4" @submit.prevent="save">
      <div class="rounded-control border border-border bg-surface-muted px-3 py-2 text-caption text-secondary">
        <div>UUID Akun Claude: <span class="font-mono text-ink">{{ member.account_uuid }}</span></div>
        <div>Data Asli Ekspor: <span class="text-ink">{{ member.full_name }} ({{ member.email }})</span></div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cm-name" class="text-label font-medium text-ink">Nama tampilan</label>
        <InputText id="cm-name" v-model="customName" placeholder="Nama member" fluid />
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cm-email" class="text-label font-medium text-ink">Email tampilan</label>
        <InputText id="cm-email" v-model="customEmail" type="email" placeholder="email@domain.com" fluid />
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <label for="cm-sub" class="text-label font-medium text-ink">Tautkan ke Langganan Klien</label>
          <RouterLink
            to="/dashboard/subscriptions"
            class="inline-flex items-center gap-1 text-caption font-medium text-accent hover:underline"
          >
            Kelola Langganan
            <PhArrowSquareOut class="size-3" aria-hidden="true" />
          </RouterLink>
        </div>
        <Select
          v-model="subscriptionId"
          input-id="cm-sub"
          :options="subOptions"
          option-label="label"
          option-value="id"
          show-clear
          filter
          placeholder="Pilih langganan seat klien (opsional)"
          empty-message="Belum ada data Langganan Klien"
          fluid
        />
        <p class="text-caption text-tertiary">
          Menautkan member ke Langganan Klien mengaktifkan pemantauan otomatis seat menunggak dan pendapatan kursinya.
        </p>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="cm-notes" class="text-label font-medium text-ink">Catatan internal owner</label>
        <Textarea id="cm-notes" v-model="notes" rows="3" placeholder="Catatan seat, nomor WA klien, atau histori teguran…" fluid />
      </div>

      <div class="flex justify-end gap-2 border-t border-border pt-3">
        <Button type="button" severity="secondary" outlined label="Batal" @click="visible = false" />
        <Button type="submit" label="Simpan Perubahan" :loading="updateMut.isPending.value" />
      </div>
    </form>
  </Dialog>
</template>
