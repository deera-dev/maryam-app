import { z } from 'zod'
import type { Directory } from '@/shared/entry-table/directory'
import { messages } from '@/shared/messages'
import { readNewSuppliers } from './new-suppliers'
import { readOldDebts } from './old-debt-rows'

const texts = messages.entryTable

const typedFields = z.object({
  rows: z.string().min(1, texts.empty),
  new_suppliers: z.string(),
})

export type OldDebtInput = z.input<typeof typedFields>

export const readTypedDebts = (typed: OldDebtInput, suppliers: Directory) =>
  readOldDebts(typed.rows, suppliers, readNewSuppliers(typed.new_suppliers))

export function oldDebtRules(suppliers: Directory) {
  return typedFields.transform((typed, context) => {
    const { problems, lines, added } = readTypedDebts(typed, suppliers)
    const wrongRows = Object.keys(problems).length
    if (typed.rows && (wrongRows > 0 || lines.length === 0)) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    return { lines, new_suppliers: added }
  })
}

export type OldDebtOutput = z.output<ReturnType<typeof oldDebtRules>>
