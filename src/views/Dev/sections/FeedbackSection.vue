<script setup lang="ts">
import { PhCalendarCheck } from '@phosphor-icons/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Panel from 'primevue/panel'
import { ref } from 'vue'

import EmptyState from '@/components/shared/EmptyState.vue'
import QueryErrorState from '@/components/shared/QueryErrorState.vue'
import { useAppConfirm } from '@/composables/common/useAppConfirm'
import { useAppToast } from '@/composables/common/useAppToast'

const toast = useAppToast()
const confirm = useAppConfirm()
const dialogOpen = ref(false)
const confirmResult = ref('')

async function askDelete() {
  const ok = await confirm({
    header: 'Hapus transaksi?',
    message: 'Transaksi akan dihapus permanen dan tercatat di audit log.',
    acceptLabel: 'Hapus',
    danger: true,
  })
  confirmResult.value = ok ? 'Dikonfirmasi' : 'Dibatalkan'
}

const sampleError = new Error('Server tidak merespons. Coba lagi nanti.')
</script>

<template>
  <Panel header="Umpan balik: toast, dialog, pesan, empty/error state" toggleable>
    <div class="grid gap-6 lg:grid-cols-2">
      <div class="flex min-w-0 flex-col gap-4">
        <div class="flex flex-wrap gap-2">
          <Button label="Toast sukses" severity="secondary" outlined @click="toast.success('Transaksi tersimpan', 'Rp 45.000 · Makan')" />
          <Button label="Toast error" severity="secondary" outlined @click="toast.error(sampleError)" />
          <Button label="Toast info" severity="secondary" outlined @click="toast.info('Backup diunduh', 'serein-backup.json')" />
          <Button label="Dialog" severity="secondary" outlined @click="dialogOpen = true" />
          <Button label="Konfirmasi hapus" severity="danger" @click="askDelete" />
          <span v-if="confirmResult" class="self-center text-label text-secondary">{{ confirmResult }}</span>
        </div>

        <Message severity="info">Info netral: data ilustrasi.</Message>
        <Message severity="success">Invoice INV/2026/11/0007 lunas.</Message>
        <Message severity="warn">Saldo diproyeksikan di bawah Rp 1 jt pada 28 Nov.</Message>
        <Message severity="error">Email atau password salah.</Message>

        <QueryErrorState :error="sampleError" @retry="toast.info('Mencoba lagi')" />
      </div>

      <div class="flex min-w-0 flex-col gap-4">
        <EmptyState
          :icon="PhCalendarCheck"
          title="Belum ada jadwal"
          description="Buat jadwal gaji pertama Anda agar tercatat otomatis tiap bulan."
          action-label="Buat jadwal"
          @action="toast.info('Aksi empty state')"
        />
      </div>
    </div>

    <Dialog v-model:visible="dialogOpen" header="Catat pembayaran" modal dismissable-mask :style="{ width: '28rem' }">
      <p class="text-secondary">Contoh dialog: radius 16, bayangan besar, footer tombol rata kanan.</p>
      <template #footer>
        <Button label="Batal" severity="secondary" outlined @click="dialogOpen = false" />
        <Button label="Simpan" @click="dialogOpen = false" />
      </template>
    </Dialog>
  </Panel>
</template>
