<script setup lang="ts">
import DataSection from './sections/DataSection.vue'
import FeedbackSection from './sections/FeedbackSection.vue'
import FormSection from './sections/FormSection.vue'
import FoundationSection from './sections/FoundationSection.vue'
</script>

<template>
  <div class="min-h-screen bg-canvas p-3">
    <main class="mx-auto flex max-w-content flex-col gap-6 rounded-panel bg-surface p-4 md:p-6">
      <header class="flex flex-col gap-1">
        <h1 class="text-h1">Katalog UI Serein</h1>
        <p class="text-secondary">
          Acuan tampilan PrimeVue + ClarioPreset (mode terang dan gelap). Halaman ini hanya ada saat development.
        </p>
      </header>
      <FoundationSection />
      <FormSection />
      <DataSection />
      <FeedbackSection />
    </main>
  </div>
</template>
