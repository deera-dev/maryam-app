import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { enteredPieces } from '@/shared/stock/typed-pieces'

export const sendRules = z
  .object({
    from_location_id: requiredChoice,
    to_location_id: requiredChoice,
    pieces: z
      .string()
      .transform((content) =>
        enteredPieces(content).map(({ size, quantity }) => ({
          product_item_id: size,
          quantity,
        })),
      )
      .refine((pieces) => pieces.length > 0, messages.openingStock.checkPieces)
      .refine(
        (pieces) => pieces.every(({ quantity }) => quantity > 0),
        messages.cutting.checkPieces,
      ),
    note: z.string().trim().max(500, messages.check.tooLong),
  })
  .refine(({ from_location_id, to_location_id }) => from_location_id !== to_location_id, {
    path: ['to_location_id'],
    message: messages.delivery.checkPlaces,
  })

export type SendInput = z.input<typeof sendRules>
export type SendOutput = z.output<typeof sendRules>
