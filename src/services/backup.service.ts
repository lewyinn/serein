import { api } from '@/services/http'

export const backupService = {
  /** Backup JSON penuh seluruh data milik pengguna. */
  async download(): Promise<Blob> {
    const res = await api.get<Blob>('v1/exports/backup', { responseType: 'blob' })
    return res.data
  },
}
