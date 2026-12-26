import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const highest = 10_000_000
const typedRates = z.record(z.string(), z.string())

export function readTypedRates(content: string): Record<string, string> {
  try {
    return typedRates.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function writeRates(rates: { id: string; amount: number | null | undefined }[]) {
  return JSON.stringify(
    Object.fromEntries(rates.map(({ id, amount }) => [id, String(amount ?? '')])),
  )
}

export const rateRules = z.object({
  rates: z
    .string()
    .transform((content) =>
      Object.entries(readTypedRates(content)).map(([id, typed]) => ({
        finishing_task_id: id,
        amount: typed ? Number(typed) : null,
      })),
    )
    .refine(
      (rates) =>
        rates.every(({ amount }) => amount === null || (amount > 0 && amount <= highest)),
      messages.wageRate.checkAmount,
    ),
  effective_from: z.string().refine((day) => day >= today(), messages.wageRate.checkDay),
})
