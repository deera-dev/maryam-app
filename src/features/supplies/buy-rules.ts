import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import {
  checkPayment,
  priceRule,
  purchaseFields,
  readQuantity,
} from '@/shared/purchases/purchase-rules'

export const buyRules = z
  .object({
    ...purchaseFields,
    supply_id: requiredChoice,
    quantity: z
      .string()
      .transform(readQuantity)
      .refine((quantity) => quantity > 0, messages.purchase.checkQuantity),
    total_price: priceRule,
  })
  .superRefine(checkPayment)

export type BuyInput = z.input<typeof buyRules>
export type BuyOutput = z.output<typeof buyRules>
