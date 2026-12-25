import { z } from 'zod'
import { messages } from '@/shared/messages'
import { readReasons } from '@/shared/stock/typed-reasons'

export const finishRules = z.object({
  reasons: z
    .string()
    .transform((content) =>
      Object.entries(readReasons(content)).map(([id, { reason, note }]) => ({
        product_item_id: id,
        reason,
        note,
      })),
    )
    .refine(
      (reasons) => reasons.every(({ reason }) => reason),
      messages.stockDifference.checkReason,
    )
    .refine(
      (reasons) => reasons.every(({ reason, note }) => reason !== 'other' || note.trim()),
      messages.stockDifference.checkNote,
    ),
})
