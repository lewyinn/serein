<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'

import { useAuthStore } from '@/stores/auth'

import CtaSection from './sections/CtaSection.vue'
import HeroSection from './sections/HeroSection.vue'
import MorningTimeline from './sections/MorningTimeline.vue'
import PillarSection from './sections/PillarSection.vue'

const FinanceFragment = defineAsyncComponent(() => import('./sections/FinanceFragment.vue'))
const ScheduleFragment = defineAsyncComponent(() => import('./sections/ScheduleFragment.vue'))
const InvoiceFragment = defineAsyncComponent(() => import('./sections/InvoiceFragment.vue'))

const auth = useAuthStore()
const loggedIn = computed(() => auth.isAuthenticated)
</script>

<template>
  <div class="flex flex-col gap-24 pb-24 md:gap-32 md:pb-32">
    <HeroSection :logged-in="loggedIn" />

    <div class="flex flex-col gap-24 md:gap-32">
      <PillarSection id="keuangan" title="Satu buku, dua dunia.">
        <template #body>
          <p>Tandai setiap transaksi Personal atau Bisnis. Akunnya tetap satu, laporannya terpisah.</p>
          <p>Overview, Personal, dan Bisnis punya dashboard masing-masing tanpa buku ganda.</p>
        </template>
        <template #fragment><FinanceFragment /></template>
      </PillarSection>

      <PillarSection id="jadwal" title="Tahu saldo bulan depan, hari ini." reverse>
        <template #body>
          <p>Gaji tiap tanggal 25, langganan bulanan, uang makan hari kerja: cukup dibuat sekali.</p>
          <p>Proyeksi 30, 60, atau 90 hari memberi tahu kapan saldo menyentuh batas aman.</p>
        </template>
        <template #fragment><ScheduleFragment /></template>
      </PillarSection>

      <PillarSection id="invoice" title="Tagih klien dalam dua menit.">
        <template #body>
          <p>Pajak bebas diatur: PPN menambah, PPh 23 memotong. Totalnya dihitung otomatis dengan presisi.</p>
          <p>Bagikan link atau PDF. Saat dibayar, pemasukan bisnis tercatat dengan sendirinya.</p>
        </template>
        <template #fragment><InvoiceFragment /></template>
      </PillarSection>
    </div>

    <MorningTimeline />
    <CtaSection :logged-in="loggedIn" />
  </div>
</template>
