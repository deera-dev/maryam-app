import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { Sale } from './sale-requests'

const texts = messages.salesReturn

export type ReturnedItem = { sale_item_id: string; quantity: number }

const amountRules = z.record(z.string(), z.number())

export function readAmounts(content: string): Record<string, number> {
  try {
    return amountRules.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function toReturnedItems(content: string): ReturnedItem[] {
  return Object.entries(readAmounts(content))
    .filter(([, quantity]) => quantity > 0)
    .map(([sale_item_id, quantity]) => ({ sale_item_id, quantity }))
}

export function everythingLeft({ lines }: Pick<Sale, 'lines'>) {
  return Object.fromEntries(
    lines.flatMap(({ items }) =>
      items.map(({ id, quantity, returned }) => [id, quantity - returned]),
    ),
  )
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
