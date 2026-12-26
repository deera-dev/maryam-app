import { z } from 'zod'
import type { Directory } from '@/shared/entry-table/directory'
import { messages } from '@/shared/messages'
import { readFixedCosts } from './fixed-cost-rows'

const texts = messages.fixedCost
const tableTexts = messages.entryTable
export const roundingSteps = ['500', '100', '1'] as const

const typedFields = z.object({
  starts_on: z.string().min(1, texts.checkDay),
  rounding: z.string(),
  rows: z.string().min(1, tableTexts.empty),
  confirmed_day: z.string(),
})

export type FixedCostInput = z.input<typeof typedFields>

export function fixedCostRules(places: Directory) {
  return typedFields.transform(
    ({ starts_on, rounding, rows, confirmed_day }, context) => {
      const { problems, lines } = readFixedCosts(rows, places)
      const wrongRows = Object.keys(problems).length
      if (rows && (wrongRows > 0 || lines.length === 0)) {
        context.addIssue({
          code: 'custom',
          path: ['rows'],
          message: wrongRows
            ? tableTexts.check.replace('{amount}', String(wrongRows))
            : tableTexts.empty,
        })
      }
      return {
        starts_on,
        rounding_step: Number(rounding),
        lines,
        is_confirmed: confirmed_day === starts_on,
      }
    },
  )
}

export type FixedCostOutput = z.output<ReturnType<typeof fixedCostRules>>
