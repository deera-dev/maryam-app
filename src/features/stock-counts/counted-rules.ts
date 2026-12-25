import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { filledPieces } from '@/shared/stock/typed-pieces'
import type { CountedModel } from './count-requests'

const group = 'items'

export const countedRules = z.object({
  stock_count_id: requiredChoice,
  product_model_id: requiredChoice,
  pieces: z
    .string()
    .transform((content) =>
      filledPieces(content).map(({ size, quantity }) => ({
        product_item_id: size,
        quantity,
      })),
    )
    .refine((pieces) => pieces.length > 0, messages.openingStock.checkPieces)
    .refine(
      (pieces) => pieces.every(({ quantity }) => quantity >= 0),
      messages.stockCount.checkPieces,
    ),
})

export type CountedInput = z.input<typeof countedRules>
export type CountedOutput = z.output<typeof countedRules>

export function writeCounted(typed: Record<string, string>) {
  return JSON.stringify({ [group]: typed })
}

export function typedBefore(model: CountedModel | undefined) {
  if (!model) return '{}'
  return writeCounted(
    Object.fromEntries(model.items.map(({ id, counted }) => [id, String(counted)])),
  )
}
