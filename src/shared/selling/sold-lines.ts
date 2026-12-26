import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'

export type SaleUnit = Database['public']['Enums']['sale_unit']

const texts = messages.selling

const soldLineRules = z.object({
  id: z.string(),
  model_id: z.string(),
  code: z.string(),
  size_id: z.string(),
  size_name: z.string(),
  unit: z.enum(['color_set', 'single_piece']),
  price: z.string(),
  listed_price: z.string(),
  items: z.array(z.object({ id: z.string(), name: z.string(), quantity: z.number() })),
})

export type SoldLine = z.infer<typeof soldLineRules>

export function readSoldLines(content: string): SoldLine[] {
  try {
    return z.array(soldLineRules).parse(JSON.parse(content))
  } catch {
    return []
  }
}

export const writeSoldLines = (lines: SoldLine[]) => JSON.stringify(lines)

export function lineId(modelId: string, sizeId: string, unit: SaleUnit) {
  return [modelId, sizeId, unit].join(':')
}

export function putLine(lines: SoldLine[], line: SoldLine) {
  return lines.some(({ id }) => id === line.id)
    ? lines.map((known) => (known.id === line.id ? line : known))
    : [...lines, line]
}

export function takeOneSet(lines: SoldLine[], setId: string) {
  return lines.flatMap((line) => {
    if (line.id !== setId) return [line]
    const items = line.items.map((item) => ({ ...item, quantity: item.quantity - 1 }))
    return items.some(({ quantity }) => quantity > 0) ? [{ ...line, items }] : []
  })
}

export function countPieces(lines: Pick<SoldLine, 'items'>[]) {
  return lines
    .flatMap(({ items }) => items)
    .reduce((total, { quantity }) => total + quantity, 0)
}

export function lineWorth(line: SoldLine) {
  return countPieces([line]) * Number(line.price)
}

export function linesWorth(lines: SoldLine[]) {
  return lines.reduce((total, line) => total + lineWorth(line), 0)
}

export function takenElsewhere(lines: SoldLine[], itemId: string, ownLineId: string) {
  return countPieces(
    lines
      .filter(({ id }) => id !== ownLineId)
      .map(({ items }) => ({ items: items.filter(({ id }) => id === itemId) })),
  )
}

export function toLineArgs(lines: SoldLine[]) {
  return lines.map(({ unit, price, items }) => ({
    unit,
    price: Number(price),
    items: items.map(({ id, quantity }) => ({ product_item_id: id, quantity })),
  }))
}

export const soldLinesField = z
  .string()
  .transform(readSoldLines)
  .refine((lines) => lines.length > 0, texts.checkLines)
  .refine((lines) => lines.every(({ price }) => Number(price) > 0), texts.checkPrice)
