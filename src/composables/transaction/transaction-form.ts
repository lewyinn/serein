import { ApiError } from '@/types/common'
import type { Account } from '@/types/account'
import type { Scope } from '@/types/common'
import type { TransferPurpose } from '@/types/transaction'

const FIELD_MAP: Record<string, string> = {
  amount: 'amount',
  transfer_fee: 'transferFee',
  account_id: 'accountId',
  to_account_id: 'toAccountId',
  category_id: 'categoryId',
  occurred_on: 'occurredOn',
  scope: 'scope',
  business_id: 'businessId',
  project_id: 'projectId',
  contact_id: 'contactId',
  transfer_purpose: 'transferPurpose',
  description: 'description',
}

/** Petakan galat 422 server (snake_case) ke nama field form transaksi. */
export function transactionFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError)) return {}
  const out: Record<string, string> = {}
  for (const f of err.fieldErrors) {
    const key = FIELD_MAP[f.field] ?? f.field
    if (!out[key]) out[key] = f.message
  }
  return out
}

/** Galat form: validasi lokal lebih dulu, lalu galat dari server. */
export function mergeFieldErrors(
  local: Record<string, string | undefined>,
  server: Record<string, string>,
): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = { ...server }
  for (const [k, v] of Object.entries(local)) if (v) out[k] = v
  return out
}

export const TRANSFER_PURPOSE_OPTIONS: Array<{ label: string; value: TransferPurpose; hint: string }> = [
  { label: 'Transfer biasa', value: 'normal', hint: 'Pindah saldo di workspace yang sama' },
  { label: 'Suntik modal ke bisnis', value: 'capital_injection', hint: 'Uang pribadi masuk ke rekening bisnis' },
  { label: 'Tarik prive', value: 'owner_draw', hint: 'Uang bisnis diambil untuk pribadi' },
]

type AccountHome = Pick<Account, 'usage_scope' | 'business_id'>

/** Sama dengan backend `accountscope.Usable`: akun boleh dipakai untuk scope & bisnis ini. */
export function accountUsable(acc: AccountHome, scope: Scope, businessId: string | null): boolean {
  if (!acc.usage_scope || acc.usage_scope === 'shared') return true
  if (acc.usage_scope === 'personal') return scope === 'personal'
  if (scope !== 'business') return false
  return !acc.business_id || acc.business_id === businessId
}

/** Sama dengan backend `sameHome`: false bila transfer melintasi workspace. */
export function sameAccountHome(a: AccountHome, b: AccountHome): boolean {
  const sa = a.usage_scope ?? 'shared'
  const sb = b.usage_scope ?? 'shared'
  if (sa === 'shared' || sb === 'shared') return true
  if (sa !== sb) return false
  if (sa === 'business' && a.business_id && b.business_id) return a.business_id === b.business_id
  return true
}
