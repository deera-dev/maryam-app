import { z } from 'zod'
import { messages } from '@/shared/messages'
import { amountRule, dayRule, noteRule } from '../entry-rules'

export const paymentRules = z.object({
  supplier_id: z.string().min(1, messages.debt.checkSupplier),
  debt_ids: z
    .string()
    .min(1, messages.debt.checkDebts)
    .transform((ids) => ids.split(',')),
  amount: amountRule,
  cash_account_id: z.string().min(1, messages.cashEntry.checkAccount),
  paid_on: dayRule,
  note: noteRule,
})

export type PaymentInput = z.input<typeof paymentRules>
export type PaymentOutput = z.output<typeof paymentRules>
