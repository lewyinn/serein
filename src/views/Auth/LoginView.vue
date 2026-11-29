<script setup lang="ts">
import { PhGoogleLogo, PhLockKey, PhPlayCircle } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useDemoLoginMutation } from '@/composables/auth/useAuthMutations'
import { useLoginOptionsQuery } from '@/composables/auth/useAuthQueries'
import { useAppToast } from '@/composables/common/useAppToast'
import { authService } from '@/services/auth.service'

const route = useRoute()
const router = useRouter()
const toast = useAppToast()
const optionsQuery = useLoginOptionsQuery()
const demoLogin = useDemoLoginMutation()

const redirecting = ref(false)
const demoError = ref<string | null>(null)

/** Kode galat dikirim server lewat ?error= setelah login Google gagal. */
const GOOGLE_ERRORS: Record<string, string> = {
  not_allowed: 'Akun Google itu tidak diizinkan masuk. Serein hanya menerima akun pemiliknya.',
  cancelled: 'Login Google dibatalkan.',
  expired: 'Percobaan login sudah kedaluwarsa. Coba lagi.',
  google_failed: 'Akun Google tidak bisa diverifikasi. Coba lagi sebentar lagi.',
  google_unavailable: 'Login Google belum dikonfigurasi di server.',
}

const googleError = computed(() => {
  const code = typeof route.query.error === 'string' ? route.query.error : ''
  return code ? (GOOGLE_ERRORS[code] ?? 'Login Google gagal. Coba lagi.') : null
})

const options = computed(() => optionsQuery.data.value)
const demoLimit = computed(() => options.value?.demo_row_limit ?? 20)

function loginWithGoogle() {
  redirecting.value = true
  window.location.assign(authService.googleLoginUrl())
}

async function openDemo() {
  demoError.value = null
  try {
    await demoLogin.mutateAsync()
    toast.success('Berhasil masuk', 'Anda memakai akun demo')
    void router.replace({ name: 'dashboard' })
  } catch (err) {
    demoError.value = err instanceof Error ? err.message : 'Akun demo tidak bisa dibuka'
  }
}
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-2">
      <h1 class="text-h1">Selamat datang kembali</h1>
      <p class="text-secondary">Masuk untuk melihat uang dan kerjaanmu hari ini.</p>
    </header>

    <Message v-if="googleError" severity="error" role="alert">{{ googleError }}</Message>
    <Message v-if="demoError" severity="error" role="alert">{{ demoError }}</Message>
    <Message v-if="optionsQuery.isError.value" severity="warn" role="alert">
      Server tidak bisa dihubungi. Periksa koneksi, lalu muat ulang halaman ini.
    </Message>

    <div v-if="optionsQuery.isPending.value" class="flex flex-col gap-3">
      <Skeleton height="2.75rem" />
      <Skeleton height="2.75rem" />
    </div>

    <div v-else class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <Button
          label="Masuk dengan Google"
          fluid
          :loading="redirecting"
          :disabled="!options?.google_enabled"
          @click="loginWithGoogle"
        >
          <template #icon><PhGoogleLogo class="size-5" aria-hidden="true" /></template>
        </Button>
        <p v-if="options && !options.google_enabled" class="text-caption text-tertiary">
          Login Google belum dikonfigurasi di server.
        </p>
        <p v-else class="text-caption text-tertiary">Hanya akun Google pemilik yang diterima.</p>
      </div>

      <template v-if="options?.demo_enabled">
        <Divider align="center"><span class="text-caption text-tertiary">atau</span></Divider>

        <div class="flex flex-col gap-2">
          <Button label="Coba Demo" severity="secondary" outlined fluid :loading="demoLogin.isPending.value" @click="openDemo">
            <template #icon><PhPlayCircle class="size-5" aria-hidden="true" /></template>
          </Button>
          <p class="text-caption text-tertiary">
            Langsung masuk tanpa akun, dengan data contoh yang sudah terisi. Data baru dibatasi {{ demoLimit }} per modul dan
            dikembalikan ke awal setiap hari.
          </p>
        </div>
      </template>
    </div>

    <footer class="flex items-center gap-2 border-t border-border pt-4 text-caption text-tertiary">
      <PhLockKey class="size-4" aria-hidden="true" />
      Tanpa password. Sesi disimpan di cookie yang tidak bisa dibaca skrip.
    </footer>
  </div>
</template>
