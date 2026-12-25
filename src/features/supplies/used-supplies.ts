import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'

const texts = messages.supplyUsage

const usedSupply = z.object({
  id: z.string(),
  supply_id: z.string(),
  quantity: z.string(),
})

export type UsedSupply = z.infer<typeof usedSupply>

export function readUsedSupplies(content: string): UsedSupply[] {
  try {
    return z.array(usedSupply).parse(JSON.parse(content))
  } catch {
    return []
  }
}

export const usageRules = z.object({
  product_model_id: requiredChoice,
  used_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDate),
  usages: z
    .string()
    .transform((content) =>
      readUsedSupplies(content).map(({ quantity, ...used }) => ({
        ...used,
        quantity: readQuantity(quantity),
      })),
    )
    .refine((usages) => usages.length > 0, texts.checkSupplies)
    .refine(
      (usages) => usages.every(({ quantity }) => quantity > 0),
      messages.purchase.checkQuantity,
    ),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export type UsageInput = z.input<typeof usageRules>
export type UsageOutput = z.output<typeof usageRules>
