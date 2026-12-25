import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import {
  checkPayment,
  priceRule,
  purchaseFields,
  readQuantity,
} from '@/shared/purchases/purchase-rules'

const texts = messages.receiveFabric
const typedQuantities = z.record(z.string(), z.string())

export function readQuantities(content: string): Record<string, string> {
  try {
    return typedQuantities.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function filledQuantities(content: string) {
  return Object.entries(readQuantities(content))
    .filter(([, typed]) => typed.trim() !== '')
    .map(([colorway_id, typed]) => ({ colorway_id, quantity: readQuantity(typed) }))
}

export const receiveRules = z
  .object({
    ...purchaseFields,
    fabric_id: requiredChoice,
    unit: z.string().pipe(z.enum(['yard', 'meter', 'centimeter', 'panel'])),
    colorways: z
      .string()
      .transform(filledQuantities)
      .refine(
        (rows) => rows.length > 0 && rows.every(({ quantity }) => quantity > 0),
        messages.purchase.checkQuantity,
      ),
    unit_price: priceRule,
  })
  .superRefine((values, context) => {
    checkPayment(values, context)
    const isCounted = values.colorways.every(({ quantity }) => Number.isInteger(quantity))
    if (values.unit === 'panel' && !isCounted) {
      context.addIssue({
        code: 'custom',
        path: ['colorways'],
        message: texts.wholePanels,
      })
    }
  })

export type ReceiveInput = z.input<typeof receiveRules>
export type ReceiveOutput = z.output<typeof receiveRules>
