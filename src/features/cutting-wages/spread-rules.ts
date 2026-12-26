import { z } from 'zod'
import { messages } from '@/shared/messages'
import { type CutDirectory, readSpreads } from './spread-rows'

export function spreadRules(directory: CutDirectory) {
  return z.object({
    rows: z.string().transform((content, context) => {
      const { problems, cuts } = readSpreads(content, directory)
      const wrong = Object.keys(problems).length
      if (wrong > 0 || cuts.length === 0) {
        context.addIssue({
          code: 'custom',
          message: wrong
            ? messages.entryTable.check.replace('{amount}', String(wrong))
            : messages.cuttingWage.checkAny,
        })
      }
      return cuts
    }),
  })
}

export type SpreadInput = z.input<ReturnType<typeof spreadRules>>
export type SpreadOutput = z.output<ReturnType<typeof spreadRules>>
