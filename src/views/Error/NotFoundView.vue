<script setup lang="ts">
import { PhArrowLeft, PhCompass, PhHouse } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const homeTarget = computed(() =>
  auth.hasToken ? { to: '/dashboard', label: 'Ke dashboard' } : { to: '/', label: 'Ke beranda' },
)
const canGoBack = computed(() => typeof window !== 'undefined' && window.history.length > 1)

function goBack() {
  router.back()
}
</script>

<template>
  <section class="mx-auto flex max-w-7xl items-center justify-center px-4 py-16 md:px-6 md:py-28" aria-labelledby="nf-title">
    <div class="flex w-full max-w-lg flex-col items-start gap-6">
      <div class="flex items-center gap-3 text-tertiary">
        <PhCompass class="size-5" aria-hidden="true" />
        <span class="font-mono text-label">Kode 404</span>
      </div>

      <div class="flex flex-col gap-3">
        <h1 id="nf-title" class="text-display">Halaman ini tidak ada.</h1>
        <p class="text-body-lg text-secondary">
          Alamatnya mungkin salah ketik, sudah dipindahkan, atau belum pernah dibuat.
        </p>
      </div>

      <p class="w-full truncate rounded-control border border-border bg-surface-muted px-3 py-2 font-mono text-label text-secondary">
        {{ route.fullPath }}
      </p>

      <div class="flex flex-wrap gap-3">
        <RouterLink v-slot="{ navigate }" :to="homeTarget.to" custom>
          <Button :label="homeTarget.label" @click="navigate">
            <template #icon><PhHouse class="size-4" aria-hidden="true" /></template>
          </Button>
        </RouterLink>
        <Button v-if="canGoBack" label="Kembali" severity="secondary" outlined @click="goBack">
          <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>
  </section>
</template>
