import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { PurchaseLine } from './purchase-lines'

export type TypedPrices = Record<string, string>

const keptPrices = z.record(z.string(), z.string())

export function readPrices(content: string): TypedPrices {
  try {
    return keptPrices.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function writePrices(prices: TypedPrices) {
  return Object.values(prices).some(Boolean) ? JSON.stringify(prices) : ''
}

export function changePrice(
  prices: TypedPrices,
  lines: PurchaseLine[],
  lotId: string,
  price: string,
): TypedPrices {
  const place = lines.findIndex(({ id }) => id === lotId)
  const changed = lines[place]
  const before = prices[lotId] ?? ''
  const followers = lines
    .slice(place + 1)
    .filter(
      ({ id, name, unit, is_unpriced }) =>
        is_unpriced &&
        name === changed?.name &&
        unit === changed.unit &&
        (prices[id] ?? '') === before,
    )
  return {
    ...prices,
    [lotId]: price,
    ...Object.fromEntries(followers.map(({ id }) => [id, price])),
  }
}

export const priceRules = z.object({
  prices: z.string().transform((content, context) => {
    const typed = Object.entries(readPrices(content)).filter(([, price]) => price)
    const isWrong = typed.some(([, price]) => !(Number(price) > 0))
    if (typed.length === 0 || isWrong) {
      context.addIssue({
        code: 'custom',
        message: isWrong
          ? messages.purchase.checkPrice
          : messages.openingMaterial.noPrices,
      })
    }
    return typed.map(([lot_id, price]) => ({ lot_id, unit_price: Number(price) }))
  }),
})
export type PriceInput = z.input<typeof priceRules>
export type PriceOutput = z.output<typeof priceRules>
