<script setup lang="ts">
import { PhPlayCircle } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Divider from 'primevue/divider'
import Message from 'primevue/message'
import Skeleton from 'primevue/skeleton'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import BrandMark from '@/components/shared/BrandMark.vue'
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
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <RouterLink to="/" class="mb-2 self-start lg:hidden" aria-label="Serein, ke beranda">
        <BrandMark size="sm" />
      </RouterLink>
      <h1 class="text-h1 font-bold text-ink">Selamat datang kembali</h1>
      <p class="text-body text-secondary">
        Masuk dengan akun pemilik Serein untuk melihat keuangan dan kerjaanmu hari ini.
      </p>
    </header>

    <Message v-if="googleError" severity="error" role="alert">{{ googleError }}</Message>
    <Message v-if="demoError" severity="error" role="alert">{{ demoError }}</Message>
    <Message v-if="optionsQuery.isError.value" severity="warn" role="alert">
      Server tidak bisa dihubungi. Periksa koneksi, lalu muat ulang halaman ini.
    </Message>

    <div v-if="optionsQuery.isPending.value" class="flex flex-col gap-3">
      <Skeleton height="3rem" border-radius="999px" />
      <Skeleton height="3rem" border-radius="999px" />
    </div>

    <div v-else class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <Button
          label="Lanjutkan dengan Google"
          fluid
          rounded
          class="h-12 font-semibold"
          :loading="redirecting"
          :disabled="!options?.google_enabled"
          @click="loginWithGoogle"
        >
          <template #icon>
            <svg viewBox="0 0 24 24" class="size-5 shrink-0 rounded-full bg-surface p-0.5" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          </template>
        </Button>
        <p v-if="options && !options.google_enabled" class="text-caption text-tertiary">
          Login Google belum dikonfigurasi di server.
        </p>
      </div>

      <template v-if="options?.demo_enabled">
        <Divider align="center"><span class="text-caption text-tertiary">atau</span></Divider>

        <div class="flex flex-col gap-3">
          <Button
            label="Coba Mode Demo"
            severity="secondary"
            outlined
            fluid
            rounded
            class="h-12 bg-canvas font-semibold text-ink"
            :loading="demoLogin.isPending.value"
            @click="openDemo"
          >
            <template #icon><PhPlayCircle class="size-5" aria-hidden="true" /></template>
          </Button>
          <p class="text-caption leading-relaxed text-tertiary">
            Masuk instan dengan data contoh. Maksimal {{ demoLimit }} data baru per modul dan direset setiap hari.
          </p>
        </div>
      </template>
    </div>
  </div>
</template>
