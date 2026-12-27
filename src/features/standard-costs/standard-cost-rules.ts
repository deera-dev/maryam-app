import { z } from 'zod'
import { messages } from '@/shared/messages'
import { readStandardCosts } from './standard-cost-rows'

const tableTexts = messages.entryTable

export const standardCostRules = z
  .object({ rows: z.string(), reach: z.string(), starts_on: z.string() })
  .transform(({ rows, reach, starts_on }, context) => {
    const { problems, lines } = readStandardCosts(rows)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: tableTexts.check.replace('{amount}', String(wrongRows)),
      })
    }
    if (reach === 'later' && !starts_on) {
      context.addIssue({
        code: 'custom',
        path: ['starts_on'],
        message: messages.fixedCost.checkDay,
      })
    }
    return { lines, starts_on: reach === 'later' ? starts_on : null }
  })

export type StandardCostInput = z.input<typeof standardCostRules>
export type StandardCostOutput = z.output<typeof standardCostRules>
