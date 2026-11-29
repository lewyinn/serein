<script setup lang="ts">
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

defineProps<{ visible: boolean }>()
const emit = defineEmits<{ 'update:visible': [value: boolean] }>()

const GROUPS: Array<{ title: string; items: Array<{ keys: string[][]; label: string }> }> = [
  {
    title: 'Umum',
    items: [
      { keys: [['N']], label: 'Catat transaksi' },
      { keys: [['I']], label: 'Invoice baru' },
      { keys: [['/'], ['Ctrl', 'K']], label: 'Cari & perintah' },
      { keys: [['[']], label: 'Buka / ciutkan panel sidebar' },
      { keys: [['?']], label: 'Daftar shortcut ini' },
    ],
  },
  {
    title: 'Pindah halaman',
    items: [
      { keys: [['G', 'D']], label: 'Dashboard' },
      { keys: [['G', 'T']], label: 'Transaksi' },
    ],
  },
  {
    title: 'Di form catat transaksi',
    items: [
      { keys: [['Enter']], label: 'Simpan' },
      { keys: [['Ctrl', 'Enter']], label: 'Simpan & buat lagi' },
      { keys: [['Esc']], label: 'Tutup' },
    ],
  },
]
</script>

<template>
  <Dialog :visible="visible" modal header="Shortcut keyboard" class="w-full max-w-lg" dismissable-mask @update:visible="emit('update:visible', $event)">
    <div class="flex flex-col gap-5">
      <section v-for="g in GROUPS" :key="g.title" class="flex flex-col gap-2">
        <h3 class="text-caption font-semibold uppercase tracking-wider text-tertiary">{{ g.title }}</h3>
        <dl class="flex flex-col divide-y divide-border">
          <div v-for="item in g.items" :key="item.label" class="flex items-center justify-between gap-4 py-2">
            <dt class="text-label">{{ item.label }}</dt>
            <dd class="flex items-center gap-2">
              <template v-for="(combo, ci) in item.keys" :key="ci">
                <span v-if="ci > 0" class="text-caption text-tertiary">atau</span>
                <span class="flex items-center gap-1">
                  <Tag v-for="k in combo" :key="k" severity="secondary" :value="k" class="font-mono" />
                </span>
              </template>
            </dd>
          </div>
        </dl>
      </section>
      <p class="text-caption text-tertiary">Shortcut tidak aktif saat sedang mengetik di kolom isian. "G D" artinya tekan G lalu D.</p>
    </div>
  </Dialog>
</template>
