import { z } from 'zod'
import { requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { returnedAmounts } from '@/shared/sale-goods/returned-goods'

export type ReturnedOrderItem = { sales_order_item_id: string; quantity: number }

export function toReturnedItems(content: string): ReturnedOrderItem[] {
  return returnedAmounts(content).map(([sales_order_item_id, quantity]) => ({
    sales_order_item_id,
    quantity,
  }))
}

export const orderReturnRules = z.object({
  items: z
    .string()
    .transform(toReturnedItems)
    .refine((items) => items.length > 0, messages.salesReturn.checkItems),
  location_id: z.string().min(1, messages.check.choose),
  reason: requiredText(500),
  refund: z.string().pipe(z.enum(['now', 'keep'])),
  refund_from: z.string(),
})

export type OrderReturnInput = z.input<typeof orderReturnRules>
export type OrderReturnOutput = z.output<typeof orderReturnRules>
