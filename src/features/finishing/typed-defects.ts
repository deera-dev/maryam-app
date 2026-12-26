import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { countPieces } from '@/shared/stock/typed-pieces'

const typedDefect = z.object({
  id: z.string(),
  item: z.string(),
  outcome: z.enum(['repair', 'rejected']),
  reason: z.string(),
  card: z.string(),
  quantity: z.string(),
})
export type TypedDefect = z.infer<typeof typedDefect>

export function newDefect(): TypedDefect {
  return {
    id: crypto.randomUUID(),
    item: '',
    outcome: 'repair',
    reason: '',
    card: '',
    quantity: '1',
  }
}

export function readDefects(content: string): TypedDefect[] {
  try {
    return z.array(typedDefect).parse(JSON.parse(content))
  } catch {
    return []
  }
}

function isFilled({ item, reason, outcome, card, quantity }: TypedDefect) {
  return Boolean(
    item && reason && (card || outcome === 'rejected') && countPieces(quantity) > 0,
  )
}

export const defectRules = z.object({
  product_model_id: requiredChoice,
  defects: z
    .string()
    .refine((content) => {
      const defects = readDefects(content)
      return defects.length > 0 && defects.every(isFilled)
    }, messages.finishingDefect.checkDefects)
    .transform((content) =>
      readDefects(content).map(({ item, outcome, reason, card, quantity }) => ({
        product_item_id: item,
        outcome,
        reject_reason_id: reason,
        sewing_card_id: card || null,
        quantity: countPieces(quantity),
      })),
    ),
  found_on: z
    .string()
    .refine((day) => day !== '' && day <= today(), messages.error.checkFinishingDay),
  note: z.string().trim().max(500, messages.check.tooLong),
})
