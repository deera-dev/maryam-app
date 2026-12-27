import { z } from 'zod'
import { reasonRule } from '@/shared/corrections/correct-record'
import { messages } from '@/shared/messages'
import { readCorrection } from './corrected-lines'
import type { Purchase } from './purchase-requests'

const texts = messages.purchase

export const correctionLabels = {
  supplier_id: texts.supplier,
  due_date: texts.dueDate,
  lines: texts.items,
  note: texts.noteShort,
  reason: messages.void.reason,
}

export function correctionRules(purchase: Purchase) {
  return z.object({
    supplier_id: z
      .string()
      .refine((id) => id !== '' || purchase.payment === 'opening', messages.check.choose),
    due_date: z
      .string()
      .refine(
        (day) => purchase.payment !== 'credit' || day >= purchase.purchased_on,
        texts.checkDueDate,
      ),
    lines: z.string().transform((content, context) => {
      const { problems, lines, isEmptied } = readCorrection(purchase, content)
      const wrong = Object.keys(problems).length
      if (wrong > 0 || isEmptied) {
        context.addIssue({
          code: 'custom',
          message: isEmptied
            ? messages.purchaseCorrection.keepOne
            : messages.entryTable.check.replace('{amount}', String(wrong)),
        })
      }
      return lines
    }),
    note: z.string().trim().max(500, messages.check.tooLong),
    reason: reasonRule,
  })
}

export type CorrectionInput = z.input<ReturnType<typeof correctionRules>>
export type CorrectionOutput = z.output<ReturnType<typeof correctionRules>>
