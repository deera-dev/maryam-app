import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.cashAdvance

export function movesCash(kind: string) {
  return kind === 'advance' || kind === 'repayment'
}

export const advanceRules = z
  .object({
    staff_id: z.string().min(1, messages.check.choose),
    kind: z.enum(['advance', 'repayment', 'opening', 'write_off']),
    amount: z
      .string()
      .refine((typed) => Number(typed) > 0, texts.checkAmount)
      .transform(Number),
    occurred_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDay),
    cash_account_id: z.string(),
    note: z.string().trim().max(500, messages.check.tooLong),
  })
  .superRefine(({ kind, cash_account_id }, context) => {
    if (!movesCash(kind) || cash_account_id) return
    context.addIssue({
      code: 'custom',
      path: ['cash_account_id'],
      message: messages.payroll.checkAccount,
    })
  })
  .transform(({ cash_account_id, ...values }) => ({
    ...values,
    ...(movesCash(values.kind) ? { cash_account_id } : {}),
  }))

export type AdvanceInput = z.input<typeof advanceRules>
export type AdvanceOutput = z.output<typeof advanceRules>
