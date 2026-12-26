import { z } from 'zod'
import { messages } from '@/shared/messages'
import { returnedAmounts } from '@/shared/sale-goods/returned-goods'

const texts = messages.salesReturn

export type ReturnedItem = { sale_item_id: string; quantity: number }

export function toReturnedItems(content: string): ReturnedItem[] {
  return returnedAmounts(content).map(([sale_item_id, quantity]) => ({
    sale_item_id,
    quantity,
  }))
}

export const returnRules = z.object({
  items: z
    .string()
    .transform(toReturnedItems)
    .refine((items) => items.length > 0, texts.checkItems),
  refund_method: z.string().pipe(z.enum(['cash', 'transfer'])),
  reason: z.string().trim().max(500, messages.check.tooLong),
})

export type ReturnInput = z.input<typeof returnRules>
export type ReturnOutput = z.output<typeof returnRules>
