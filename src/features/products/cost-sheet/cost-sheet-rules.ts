import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { ClothContext } from './cloth-columns'
import { addLines, readClothRows } from './cloth-rows'
import { readCosts } from './cost-rows'

const texts = messages.entryTable
const costSheetFields = z.object({ rows: z.string(), fabrics: z.string() })

export type CostSheetInput = z.input<typeof costSheetFields>

export function readCostSheet({ rows, fabrics }: CostSheetInput, known: ClothContext) {
  const cloth = readClothRows(fabrics, known)
  const amounts = readCosts(rows, known.models, cloth.lines)
  return { cloth, amounts, costs: addLines(amounts.costs, cloth.lines) }
}

export function costSheetRules(known: ClothContext) {
  return costSheetFields.transform((typed, context) => {
    const { cloth, amounts, costs } = readCostSheet(typed, known)
    const report = (field: keyof CostSheetInput, message: string) =>
      context.addIssue({ code: 'custom', path: [field], message })
    const wrong = [
      ['rows', Object.keys(amounts.problems).length],
      ['fabrics', Object.keys(cloth.problems).length],
    ] as const
    for (const [field, count] of wrong) {
      if (count > 0) report(field, texts.check.replace('{amount}', String(count)))
    }
    if (costs.length === 0 && wrong.every(([, count]) => count === 0)) {
      report('rows', texts.empty)
    }
    return { costs }
  })
}

export type CostSheetOutput = z.output<ReturnType<typeof costSheetRules>>
