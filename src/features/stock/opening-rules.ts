import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { filledPieces } from '@/shared/stock/typed-pieces'

type ColorKind = 'colorway_id' | 'color_id'

export const colorKey = (kind: ColorKind, id: string) => `${kind}:${id}`

function toPiece({ group, size, quantity }: ReturnType<typeof filledPieces>[number]) {
  const [kind = '', id = ''] = group.split(':')
  return { [kind as ColorKind]: id, size_id: size, quantity }
}

export const openingRules = z.object({
  location_id: requiredChoice,
  product_model_id: requiredChoice,
  pieces: z
    .string()
    .transform((content) => filledPieces(content).map(toPiece))
    .refine((pieces) => pieces.length > 0, messages.openingStock.checkPieces)
    .refine(
      (pieces) => pieces.every(({ quantity }) => quantity > 0),
      messages.cutting.checkPieces,
    ),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export type OpeningInput = z.input<typeof openingRules>
export type OpeningOutput = z.output<typeof openingRules>
