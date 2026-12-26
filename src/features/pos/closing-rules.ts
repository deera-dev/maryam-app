import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.cashClosing

export function describeDifference(difference: number) {
  if (difference === 0) return texts.even
  return (difference < 0 ? texts.short : texts.over).replace(
    '{amount}',
    formatRupiah(Math.abs(difference)),
  )
}

export function closingRules(readRecorded: () => number | null) {
  return z
    .object({
      location_id: requiredChoice,
      counted: z.string().regex(/^\d+$/, texts.checkCounted),
      note: z.string().trim().max(500, messages.check.tooLong),
    })
    .superRefine(({ counted, note }, context) => {
      const recorded = readRecorded()
      if (recorded !== null && Number(counted) !== recorded && note === '') {
        context.addIssue({ code: 'custom', path: ['note'], message: texts.checkNote })
      }
    })
    .transform(({ counted, ...closing }) => ({
      ...closing,
      counted_amount: Number(counted),
      recorded_amount: readRecorded() ?? 0,
    }))
}

export type ClosingInput = z.input<ReturnType<typeof closingRules>>
export type ClosingOutput = z.output<ReturnType<typeof closingRules>>
