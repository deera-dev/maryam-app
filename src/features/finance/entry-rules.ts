import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.cashEntry

export const amountRule = z
  .string()
  .refine((typed) => Number(typed) > 0, messages.cashAdvance.checkAmount)
  .transform(Number)

export const dayRule = z
  .string()
  .refine((day) => day !== '' && day <= today(), messages.cashAdvance.checkDay)

export const noteRule = z.string().trim().max(500, messages.check.tooLong)

export const entryRules = z.object({
  kind: z.enum(['money_out', 'money_in']),
  amount: amountRule,
  cash_category_id: z.string().min(1, texts.checkCategory),
  cash_account_id: z.string().min(1, texts.checkAccount),
  occurred_on: dayRule,
  note: noteRule,
})

export type EntryInput = z.input<typeof entryRules>
export type EntryOutput = z.output<typeof entryRules>

const transferFields = z.object({
  from_account_id: z.string().min(1, texts.checkAccount),
  to_account_id: z.string().min(1, texts.checkAccount),
  amount: amountRule,
  fee: z.string().transform(Number),
  occurred_on: dayRule,
  note: noteRule,
})

export const transferRules = transferFields.refine(
  ({ from_account_id, to_account_id }) => from_account_id !== to_account_id,
  { path: ['to_account_id'], message: messages.cashTransfer.check },
)

export type TransferInput = z.input<typeof transferRules>
export type TransferOutput = z.output<typeof transferRules>
