import type { Database } from '@/lib/database.types'
import { type SellableItem, sizesOf } from './sellable-items'
import { readAmount, type TypedModel } from './typed-goods'

export type SaleLine = {
  product_item_id: string
  unit: Database['public']['Enums']['sale_unit']
  quantity: number
  price: number | null
}

export function priceOf(typed: TypedModel, item: SellableItem) {
  return Number(typed.prices[item.size_id]) || item.price
}

export function saleLines(typed: TypedModel, items: SellableItem[]): SaleLine[] {
  const line = (
    item: SellableItem,
    unit: SaleLine['unit'],
    amount: string | undefined,
  ): SaleLine[] => {
    const quantity = readAmount(amount) || 0
    return quantity > 0
      ? [{ product_item_id: item.id, unit, quantity, price: priceOf(typed, item) }]
      : []
  }
  return items.flatMap((item) => [
    ...(typed.leftOut.includes(item.id)
      ? []
      : line(item, 'color_set', typed.sets[item.size_id])),
    ...line(item, 'single_piece', typed.pieces[item.id]),
  ])
}

export function addLines(lines: SaleLine[]) {
  return {
    pieces: lines.reduce((sum, { quantity }) => sum + quantity, 0),
    price: lines.reduce((sum, { quantity, price }) => sum + quantity * (price ?? 0), 0),
  }
}

export function shortages(typed: TypedModel, items: SellableItem[]) {
  const wanted = new Map<string, number>()
  for (const { product_item_id: id, quantity } of saleLines(typed, items)) {
    wanted.set(id, (wanted.get(id) ?? 0) + quantity)
  }
  return new Map(
    items.flatMap((item) => {
      const left = Math.max(item.quantity - item.promised, 0)
      const missing = (wanted.get(item.id) ?? 0) - left
      return missing > 0 ? [[item.id, missing] as const] : []
    }),
  )
}

export function sizesInUse(typed: TypedModel, items: SellableItem[]) {
  const used = new Set(saleLines(typed, items).map((line) => line.product_item_id))
  return sizesOf(items.filter(({ id }) => used.has(id)))
}
