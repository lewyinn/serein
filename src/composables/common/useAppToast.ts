import { useToast } from 'primevue/usetoast'

const LIFE_MS = 4000

export function useAppToast() {
  const toast = useToast()

  return {
    success(summary: string, detail?: string) {
      toast.add({ severity: 'success', summary, detail, life: LIFE_MS })
    },
    info(summary: string, detail?: string) {
      toast.add({ severity: 'info', summary, detail, life: LIFE_MS })
    },
    warn(summary: string, detail?: string) {
      toast.add({ severity: 'warn', summary, detail, life: LIFE_MS })
    },
    error(error: unknown, summary = 'Gagal') {
      const detail = typeof error === 'string' ? error : error instanceof Error ? error.message : 'Terjadi kesalahan.'
      toast.add({ severity: 'error', summary, detail, life: LIFE_MS + 2000 })
    },
  }
}
