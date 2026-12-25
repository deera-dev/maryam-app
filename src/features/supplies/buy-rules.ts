import { z } from 'zod'
import { messages } from '@/shared/messages'
import { checkPayment, purchaseFields } from '@/shared/purchases/purchase-rules'
import { readBought } from './buy-rows'
import { readNewSupplies } from './new-supplies'
import type { SupplyDirectory } from './supply-directory'

const texts = messages.entryTable

const buyFields = z.object({
  ...purchaseFields,
  rows: z.string().min(1, texts.empty),
  new_supplies: z.string(),
})

export type BuyInput = z.input<typeof buyFields>

export function readTypedBought(typed: BuyInput, supplies: SupplyDirectory) {
  return readBought(typed.rows, supplies, readNewSupplies(typed.new_supplies))
}

export function buyRules(supplies: SupplyDirectory) {
  return buyFields.superRefine(checkPayment).transform((values, context) => {
    const { rows, new_supplies, ...purchase } = values
    const bought = readTypedBought(values, supplies)
    const wrongRows = Object.keys(bought.problems).length
    if (wrongRows > 0 || bought.lines.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    if (Object.values(bought.addedProblems).some((found) => Object.keys(found).length)) {
      context.addIssue({
        code: 'custom',
        path: ['new_supplies'],
        message: messages.buySupply.checkNew,
      })
    }
    return { ...purchase, lines: bought.lines, new_supplies: bought.added }
  })
}

export type BuyOutput = z.output<ReturnType<typeof buyRules>>
