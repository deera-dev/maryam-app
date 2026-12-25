import { z } from 'zod'
import { requiredChoice, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'

export const supplyUnits = [
  'roll',
  'piece',
  'pack',
  'dozen',
  'box',
  'kilogram',
  'meter',
] as const

export const supplyRules = z.object({
  name: requiredText(100),
  code: z.string().trim().max(50, messages.check.tooLong),
  supply_type_id: requiredChoice,
  unit: z.string().pipe(z.enum(supplyUnits)),
  minimum_quantity: z
    .string()
    .trim()
    .refine(
      (typed) => typed === '' || readQuantity(typed) > 0,
      messages.purchase.checkQuantity,
    )
    .transform((typed) => (typed === '' ? null : readQuantity(typed))),
})

export type SupplyInput = z.input<typeof supplyRules>
export type SupplyOutput = z.output<typeof supplyRules>
