import { useAuthStore } from '@/stores/auth'
import type { Permission } from '@/types/auth'

/** Izin akun aktif. Developer punya semua izin; akun demo tidak punya audit.read. */
export function usePermission() {
  const auth = useAuthStore()
  return {
    can: (permission: Permission) => auth.can(permission),
  }
}
