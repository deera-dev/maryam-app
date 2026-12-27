import { z } from 'zod'
import { messages } from '@/shared/messages'
import { type CostedModels, readCosts } from './cost-rows'

const texts = messages.entryTable
const costSheetFields = z.object({ rows: z.string().min(1, texts.empty) })

export type CostSheetInput = z.input<typeof costSheetFields>

export function costSheetRules(models: CostedModels) {
  return costSheetFields.transform(({ rows }, context) => {
    const { problems, costs } = readCosts(rows, models)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0 || costs.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    return { costs }
  })
}

export type CostSheetOutput = z.output<ReturnType<typeof costSheetRules>>
