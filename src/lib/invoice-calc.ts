import Big from 'big.js'

import type { InvoiceCalcInput, InvoiceCalcResult } from '@/types/invoice'

const DECIMAL_2 = /^\d+(\.\d{1,2})?$/

export class InvoiceCalcError extends Error {
  readonly field: string
  constructor(message: string, field: string) {
    super(message)
    this.name = 'InvoiceCalcError'
    this.field = field
  }
}

function roundHalfUp(value: Big): number {
  return value.round(0, Big.roundHalfUp).toNumber()
}

function parseDecimal(value: string, field: string, label: string): Big {
  const v = (value ?? '').trim()
  if (!DECIMAL_2.test(v)) throw new InvoiceCalcError(`${label} harus angka dengan maksimal 2 desimal`, field)
  return new Big(v)
}

function calculateInvoice(input: InvoiceCalcInput): InvoiceCalcResult {
  const itemAmounts = input.items.map((item, i) => {
    if (!item.description.trim()) throw new InvoiceCalcError('Deskripsi item wajib diisi', `items.${i}.description`)
    if (!Number.isSafeInteger(item.unit_price) || item.unit_price < 0) {
      throw new InvoiceCalcError('Harga harus bilangan bulat ≥ 0', `items.${i}.unit_price`)
    }
    const qty = parseDecimal(item.qty, `items.${i}.qty`, 'Qty')
    return roundHalfUp(qty.times(item.unit_price))
  })
  const subtotal = itemAmounts.reduce((sum, a) => sum + a, 0)

  let discountAmount = 0
  const discount = input.discount
  if (discount && discount.value !== '' && discount.value !== '0') {
    const value = parseDecimal(discount.value, 'discount.value', 'Diskon')
    if (discount.type === 'percent') {
      if (value.gt(100)) throw new InvoiceCalcError('Diskon persen maksimal 100', 'discount.value')
      discountAmount = roundHalfUp(new Big(subtotal).times(value).div(100))
    } else {
      if (!value.eq(value.round(0))) throw new InvoiceCalcError('Diskon nominal harus rupiah utuh', 'discount.value')
      discountAmount = value.toNumber()
    }
    discountAmount = Math.min(Math.max(discountAmount, 0), subtotal)
  }
  const dpp = subtotal - discountAmount

  let taxAddTotal = 0
  let taxDeductTotal = 0
  const taxAmounts = input.taxes.map((tax, j) => {
    if (!tax.name.trim()) throw new InvoiceCalcError('Nama pajak wajib diisi', `taxes.${j}.name`)
    const rate = parseDecimal(tax.rate, `taxes.${j}.rate`, 'Tarif pajak')
    if (rate.gt(100)) throw new InvoiceCalcError('Tarif pajak maksimal 100%', `taxes.${j}.rate`)
    const amount = roundHalfUp(new Big(dpp).times(rate).div(100))
    if (tax.mode === 'deduct') taxDeductTotal += amount
    else taxAddTotal += amount
    return amount
  })

  return {
    item_amounts: itemAmounts,
    subtotal,
    discount_amount: discountAmount,
    dpp,
    tax_amounts: taxAmounts,
    tax_add_total: taxAddTotal,
    tax_deduct_total: taxDeductTotal,
    total: dpp + taxAddTotal - taxDeductTotal,
  }
}

export function tryCalculateInvoice(input: InvoiceCalcInput): { result: InvoiceCalcResult | null; error: InvoiceCalcError | null } {
  try {
    return { result: calculateInvoice(input), error: null }
  } catch (err) {
    if (err instanceof InvoiceCalcError) return { result: null, error: err }
    throw err
  }
}

export function lineAmount(qty: string, unitPrice: number | null): number | null {
  if (!DECIMAL_2.test((qty ?? '').trim()) || unitPrice === null || !Number.isSafeInteger(unitPrice)) return null
  return roundHalfUp(new Big(qty.trim()).times(unitPrice))
}
