<script setup lang="ts">
import { PhArrowLeft, PhShieldWarning, PhSquaresFour } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const from = computed(() => (typeof route.query.from === 'string' ? route.query.from : null))
const canGoBack = computed(() => typeof window !== 'undefined' && window.history.length > 1)

function goBack() {
  router.back()
}
</script>

<template>
  <section class="mx-auto flex max-w-7xl items-center justify-center px-4 py-16 md:px-6 md:py-28" aria-labelledby="fb-title">
    <div class="flex w-full max-w-lg flex-col items-start gap-6">
      <div class="flex items-center gap-3 text-warning">
        <PhShieldWarning class="size-5" aria-hidden="true" />
        <span class="font-mono text-label">Kode 403</span>
      </div>

      <div class="flex flex-col gap-3">
        <h1 id="fb-title" class="text-display">Akses ditolak.</h1>
        <p class="text-body-lg text-secondary">
          Akun Anda tidak punya izin untuk membuka halaman ini. Periksa kembali pengaturan akses halaman.
        </p>
      </div>

      <p
        v-if="from"
        class="w-full truncate rounded-control border border-border bg-surface-muted px-3 py-2 font-mono text-label text-secondary"
      >
        {{ from }}
      </p>

      <div class="flex flex-wrap gap-3">
        <RouterLink v-slot="{ navigate }" to="/dashboard" custom>
          <Button label="Ke dashboard" @click="navigate">
            <template #icon><PhSquaresFour class="size-4" aria-hidden="true" /></template>
          </Button>
        </RouterLink>
        <Button v-if="canGoBack" label="Kembali" severity="secondary" outlined @click="goBack">
          <template #icon><PhArrowLeft class="size-4" aria-hidden="true" /></template>
        </Button>
      </div>
    </div>
  </section>
</template>
