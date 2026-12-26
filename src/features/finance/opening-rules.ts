import { z } from 'zod'
import { messages } from '@/shared/messages'
import { dayRule } from './entry-rules'

const typedBalances = z.record(z.string(), z.string())

export function readBalances(text: string) {
  return text ? typedBalances.parse(JSON.parse(text)) : {}
}

export function writeBalances(balances: Record<string, string>) {
  const filled = Object.entries(balances).filter(([, typed]) => typed)
  return filled.length > 0 ? JSON.stringify(Object.fromEntries(filled)) : ''
}

export const openingRules = z.object({
  occurred_on: dayRule,
  balances: z
    .string()
    .min(1, messages.openingBalance.empty)
    .transform((text) =>
      Object.entries(readBalances(text)).map(([cash_account_id, typed]) => ({
        cash_account_id,
        amount: Number(typed),
      })),
    ),
})

export type OpeningInput = z.input<typeof openingRules>
export type OpeningOutput = z.output<typeof openingRules>
