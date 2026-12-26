import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { UsageDirectory } from './usage-directory'
import { readUsages } from './usage-rows'

const texts = messages.supplyUsage

export function usageRules(directory: UsageDirectory) {
  return z.object({
    rows: z.string().transform((content, context) => {
      const { problems, lines } = readUsages(content, directory)
      const wrong = Object.keys(problems).length
      if (wrong > 0 || lines.length === 0) {
        context.addIssue({
          code: 'custom',
          message: wrong
            ? messages.entryTable.check.replace('{amount}', String(wrong))
            : texts.checkSupplies,
        })
      }
      return lines
    }),
    used_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDate),
    note: z.string().trim().max(500, messages.check.tooLong),
  })
}

export type UsageInput = z.input<ReturnType<typeof usageRules>>
export type UsageOutput = z.output<ReturnType<typeof usageRules>>
