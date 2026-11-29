<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { computed, ref, watch } from 'vue'

import { useUpdateMeMutation } from '@/composables/auth/useAuthMutations'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const updateMe = useUpdateMeMutation()

const name = ref('')
const submitted = ref(false)
const formError = ref<string | null>(null)

const isDirty = computed(() => name.value.trim() !== (auth.user?.name ?? ''))
const nameError = computed(() => {
  const len = name.value.trim().length
  return len >= 2 && len <= 100 ? undefined : 'Nama 2–100 karakter'
})
const shownError = computed(() => (submitted.value ? nameError.value : undefined))

watch(
  () => auth.user?.name,
  (current) => {
    name.value = current ?? ''
  },
  { immediate: true },
)

async function submit() {
  submitted.value = true
  if (nameError.value) return
  formError.value = null
  try {
    await updateMe.mutateAsync({ name: name.value.trim() })
    submitted.value = false
  } catch (err) {
    formError.value = err instanceof Error ? err.message : 'Gagal memperbarui profil'
  }
}
</script>

<template>
  <Card>
    <template #title>
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-h2">Profil</h2>
        <Tag :value="auth.isDeveloper ? 'Developer' : 'Akun demo'" :severity="auth.isDeveloper ? 'success' : 'secondary'" />
      </div>
    </template>
    <template #content>
      <form class="flex flex-col gap-4" novalidate @submit.prevent="submit">
        <Message v-if="formError" severity="error" size="small">{{ formError }}</Message>
        <Message v-if="auth.isDemo" severity="info" size="small">
          Ini akun demo yang dipakai bersama, jadi profilnya tidak bisa diubah.
        </Message>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="flex min-w-0 flex-col gap-1">
            <label for="pr-name" class="text-label text-secondary">Nama</label>
            <InputText id="pr-name" v-model="name" autocomplete="name" fluid :disabled="auth.isDemo" :invalid="!!shownError" />
            <Message v-if="shownError" severity="error" size="small" variant="simple">{{ shownError }}</Message>
          </div>
          <div class="flex min-w-0 flex-col gap-1">
            <label for="pr-email" class="text-label text-secondary">Email</label>
            <InputText id="pr-email" :model-value="auth.user?.email ?? ''" type="email" fluid disabled aria-describedby="pr-email-help" />
            <p v-if="auth.isDeveloper" id="pr-email-help" class="text-caption text-tertiary">
              Email mengikuti akun Google yang dipakai masuk. Untuk menggantinya, ubah <code>OWNER_EMAIL</code> di server.
            </p>
          </div>
        </div>
        <div v-if="auth.isDeveloper" class="flex justify-end">
          <Button type="submit" label="Simpan" :disabled="!isDirty" :loading="updateMe.isPending.value" />
        </div>
      </form>
    </template>
  </Card>
</template>
