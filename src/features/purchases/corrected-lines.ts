import { z } from 'zod'
import { readKept } from '@/shared/entry-table/kept-json'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import type { PurchaseLine } from './purchase-lines'
import type { Purchase } from './purchase-requests'

const texts = messages.purchaseCorrection

const typedLine = z.object({ quantity: z.string(), price: z.string() })
const typedLines = z.record(z.string(), typedLine)
export type TypedLine = z.infer<typeof typedLine>
type TypedLines = Record<string, TypedLine>
type LineProblems = Partial<Record<keyof TypedLine, string>>

export type CorrectedLine = {
  lot_id: string
  quantity: number
  unit_price: number | null
  total_price: number | null
}

export const readTypedLines = (content: string) =>
  readKept<TypedLines>(typedLines, content, {})

export const isPricedByTotal = ({ kind, payment }: Purchase) =>
  kind === 'supply' && payment !== 'opening'

export function keptLine(purchase: Purchase, line: PurchaseLine): TypedLine {
  const price = isPricedByTotal(purchase) ? line.total_price : line.unit_price
  return {
    quantity: String(line.quantity).replace('.', ','),
    price: price === null ? '' : String(price),
  }
}

function findProblems(line: PurchaseLine, typed: TypedLine): LineProblems {
  const quantity = readQuantity(typed.quantity)
  const problems: LineProblems = {}
  if (!(quantity >= 0)) problems.quantity = messages.purchase.checkQuantity
  else if (quantity < line.used) problems.quantity = texts.belowUsed
  const isLeftOpen = line.is_unpriced && !typed.price
  if (quantity !== 0 && !isLeftOpen && !(Number(typed.price) > 0)) {
    problems.price = messages.purchase.checkPrice
  }
  return problems
}

function toCorrected(purchase: Purchase, lotId: string, typed: TypedLine): CorrectedLine {
  const price = typed.price ? Number(typed.price) : null
  const byTotal = isPricedByTotal(purchase)
  return {
    lot_id: lotId,
    quantity: readQuantity(typed.quantity),
    unit_price: byTotal ? null : price,
    total_price: byTotal ? price : null,
  }
}

const totalOf = ({ quantity, unit_price, total_price }: CorrectedLine) =>
  quantity === 0 ? 0 : (total_price ?? Math.round(quantity * (unit_price ?? 0)))

export function readCorrection(purchase: Purchase, content: string) {
  const typed = readTypedLines(content)
  const problems: Record<string, LineProblems> = {}
  const lines: CorrectedLine[] = []
  let total = 0

  for (const line of purchase.lines) {
    const kept = keptLine(purchase, line)
    const entered = typed[line.id] ?? kept
    if (entered.quantity === kept.quantity && entered.price === kept.price) {
      total += line.total_price ?? 0
      continue
    }
    const found = findProblems(line, entered)
    if (Object.keys(found).length > 0) {
      problems[line.id] = found
      continue
    }
    const corrected = toCorrected(purchase, line.id, entered)
    lines.push(corrected)
    total += totalOf(corrected)
  }
  const emptied = lines.filter(({ quantity }) => quantity === 0).length
  return { problems, lines, total, isEmptied: emptied === purchase.lines.length }
}
