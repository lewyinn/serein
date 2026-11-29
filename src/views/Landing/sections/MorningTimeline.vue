<script setup lang="ts">
import { useMediaQuery } from '@vueuse/core'
import Timeline from 'primevue/timeline'

const desktop = useMediaQuery('(min-width: 768px)')

const events = [
  { time: '07:59', text: 'Kamu masih tidur' },
  { time: '08:00', text: 'Jadwal gaji tercatat otomatis' },
  { time: '08:00', text: 'Tagihan langganan diproses' },
  { time: '08:01', text: 'Invoice jatuh tempo ditandai' },
  { time: '08:15', text: 'Kamu buka dashboard, semuanya sudah jelas' },
]
</script>

<template>
  <section class="px-3 md:px-6" aria-labelledby="morning-title">
    <div class="mx-auto flex max-w-7xl flex-col gap-10 border-y border-border px-2 py-16 md:px-12 md:py-20">
      <h2 id="morning-title" class="max-w-xl text-h1 md:text-display">Pukul 08:00, Serein sudah bekerja.</h2>
      <Timeline
        :value="events"
        :layout="desktop ? 'horizontal' : 'vertical'"
        :align="desktop ? 'top' : 'left'"
        :pt="{
          event: { class: desktop ? 'flex-1 min-w-0' : undefined },
          eventOpposite: { class: 'hidden' },
        }"
      >
        <template #marker="{ index }">
          <span
            :class="['block size-3 rounded-full border-2', index === events.length - 1 ? 'border-accent bg-accent' : 'border-border-strong bg-surface']"
            aria-hidden="true"
          />
        </template>
        <template #content="{ item }">
          <div class="flex flex-col gap-1 pb-6 md:pb-0 md:pr-4">
            <span class="num font-mono text-caption text-accent">{{ item.time }}</span>
            <span class="text-label text-secondary">{{ item.text }}</span>
          </div>
        </template>
      </Timeline>
    </div>
  </section>
</template>
