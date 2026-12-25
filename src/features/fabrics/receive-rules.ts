import { z } from 'zod'
import { messages } from '@/shared/messages'
import { checkPayment, purchaseFields } from '@/shared/purchases/purchase-rules'
import type { FabricDirectory } from './fabric-directory'
import { readNewColors, readNewFabrics } from './new-fabrics'
import { readReceipt } from './receipt-rows'

const texts = messages.entryTable
const units = z.enum(['yard', 'meter', 'centimeter'])

const receiveFields = z.object({
  ...purchaseFields,
  unit: z.string().pipe(units),
  rows: z.string().min(1, texts.empty),
  new_fabrics: z.string(),
  new_colors: z.string(),
})

export type ReceiveInput = z.input<typeof receiveFields>

export function readTypedReceipt(typed: ReceiveInput, fabrics: FabricDirectory) {
  return readReceipt(typed.rows, {
    fabrics,
    newFabrics: readNewFabrics(typed.new_fabrics),
    newColors: readNewColors(typed.new_colors),
    unit: units.catch('yard').parse(typed.unit),
  })
}

export function receiveRules(fabrics: FabricDirectory) {
  return receiveFields.superRefine(checkPayment).transform((values, context) => {
    const { rows, new_fabrics, new_colors, unit, ...purchase } = values
    const receipt = readTypedReceipt(values, fabrics)
    const wrongRows = Object.keys(receipt.problems).length
    if (wrongRows > 0 || receipt.lines.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    if (Object.values(receipt.addedProblems).some((found) => Object.keys(found).length)) {
      context.addIssue({
        code: 'custom',
        path: ['new_fabrics'],
        message: messages.receiveFabric.checkNew,
      })
    }
    return { ...purchase, lines: receipt.lines, new_fabrics: receipt.added }
  })
}

export type ReceiveOutput = z.output<ReturnType<typeof receiveRules>>
