import { z } from 'zod'
import { messages } from '@/shared/messages'
import { checkPayment, purchaseFields } from '@/shared/purchases/purchase-rules'
import type { FabricDirectory } from './fabric-directory'
import { readNewColors, readNewFabrics } from './new-fabrics'
import { type Receipt, readReceipt } from './receipt-rows'

const texts = messages.entryTable
const units = z.enum(['yard', 'meter', 'centimeter'])

export const receiptFields = {
  unit: z.string().pipe(units),
  rows: z.string().min(1, texts.empty),
  new_fabrics: z.string(),
  new_colors: z.string(),
}

const receiveFields = z.object({ ...purchaseFields, ...receiptFields })

export type ReceiptInput = {
  unit: string
  rows: string
  new_fabrics: string
  new_colors: string
}

export const emptyReceipt = (): ReceiptInput => ({
  unit: 'yard',
  rows: '',
  new_fabrics: '',
  new_colors: '',
})

export type ReceiveInput = z.input<typeof receiveFields>

export function readTypedReceipt(
  typed: ReceiptInput,
  fabrics: FabricDirectory,
  isOpening = false,
) {
  return readReceipt(typed.rows, {
    fabrics,
    newFabrics: readNewFabrics(typed.new_fabrics),
    newColors: readNewColors(typed.new_colors),
    unit: units.catch('yard').parse(typed.unit),
    isOpening,
  })
}

export function checkReceipt(receipt: Receipt, context: z.RefinementCtx) {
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
  return { lines: receipt.lines, new_fabrics: receipt.added }
}

export function receiveRules(fabrics: FabricDirectory) {
  return receiveFields.superRefine(checkPayment).transform((values, context) => {
    const { rows, new_fabrics, new_colors, unit, ...purchase } = values
    return { ...purchase, ...checkReceipt(readTypedReceipt(values, fabrics), context) }
  })
}

export type ReceiveOutput = z.output<ReturnType<typeof receiveRules>>
