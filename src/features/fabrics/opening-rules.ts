import { z } from 'zod'
import { countedOn, openingNote } from '@/shared/purchases/opening-rules'
import type { FabricDirectory } from './fabric-directory'
import { checkReceipt, readTypedReceipt, receiptFields } from './receive-rules'

const openingFields = z.object({
  ...receiptFields,
  counted_on: countedOn,
  note: openingNote,
})

export function fabricOpeningRules(fabrics: FabricDirectory) {
  return openingFields.transform((values, context) => ({
    counted_on: values.counted_on,
    note: values.note,
    ...checkReceipt(readTypedReceipt(values, fabrics, true), context),
  }))
}

export type FabricOpeningInput = z.input<typeof openingFields>
export type FabricOpeningOutput = z.output<ReturnType<typeof fabricOpeningRules>>
