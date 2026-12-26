import { z } from 'zod'
import { countedOn, openingNote } from '@/shared/purchases/opening-rules'
import { boughtFields, checkBought, readTypedBought } from './buy-rules'
import type { SupplyDirectory } from './supply-directory'

const openingFields = z.object({
  ...boughtFields,
  counted_on: countedOn,
  note: openingNote,
})

export function supplyOpeningRules(supplies: SupplyDirectory) {
  return openingFields.transform((values, context) => ({
    counted_on: values.counted_on,
    note: values.note,
    ...checkBought(readTypedBought(values, supplies, 'unit_price'), context),
  }))
}

export type SupplyOpeningInput = z.input<typeof openingFields>
export type SupplyOpeningOutput = z.output<ReturnType<typeof supplyOpeningRules>>
