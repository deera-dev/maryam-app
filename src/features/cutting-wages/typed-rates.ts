import { z } from 'zod'
import { type CuttingRate, mostSpreads } from '@/shared/cutting-rates'
import { messages } from '@/shared/messages'

const texts = messages.cuttingRate
const highest = 10_000_000
const fewestShown = 5
const typedAmounts = z.array(z.string())

export function readAmounts(content: string): string[] {
  try {
    return typedAmounts.parse(JSON.parse(content))
  } catch {
    return []
  }
}

export function writeAmounts(rates: CuttingRate[]) {
  const longest = Math.max(fewestShown, ...rates.map(({ spreads }) => spreads))
  return JSON.stringify(
    Array.from({ length: longest }, (_, place) =>
      String(rates.find(({ spreads }) => spreads === place + 1)?.amount ?? ''),
    ),
  )
}

export const canAddSpread = (amounts: string[]) => amounts.length < mostSpreads

export const typedRatesRule = z
  .string()
  .transform((content) =>
    readAmounts(content).flatMap((typed, place) =>
      typed ? [{ spreads: place + 1, amount: Number(typed) }] : [],
    ),
  )
  .refine((rates) => rates.length > 0, texts.checkRates)
  .refine(
    (rates) => rates.every(({ amount }) => amount > 0 && amount <= highest),
    messages.wageRate.checkAmount,
  )

export const rateRules = z.object({
  rates: typedRatesRule,
  effective_from: z.string().min(1, messages.wageRate.checkDay),
})
