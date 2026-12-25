import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.cashAdvance

export const advanceRules = z
  .object({
    worker_id: z.string().min(1, messages.workerPicker.check),
    kind: z.enum(['advance', 'repayment', 'opening', 'write_off']),
    amount: z
      .string()
      .refine((typed) => Number(typed) > 0, texts.checkAmount)
      .transform(Number),
    occurred_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDay),
    handover: z.enum(['with_wage', 'now']),
    cash_account_id: z.string(),
    note: z.string().trim().max(500, messages.check.tooLong),
  })
  .superRefine((values, context) => {
    if (needsCash(values) && !values.cash_account_id) {
      context.addIssue({
        code: 'custom',
        path: ['cash_account_id'],
        message: messages.payroll.checkAccount,
      })
    }
  })
  .transform(({ handover, cash_account_id, ...values }) => ({
    ...values,
    ...(needsCash({ handover, kind: values.kind }) ? { cash_account_id } : {}),
  }))

export type AdvanceInput = z.input<typeof advanceRules>
export type AdvanceOutput = z.output<typeof advanceRules>

export function needsCash({ kind, handover }: { kind: string; handover: string }) {
  return kind === 'repayment' || (kind === 'advance' && handover === 'now')
}
