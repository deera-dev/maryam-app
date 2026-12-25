import { z } from 'zod'
import { messages } from '@/shared/messages'
import { readPrices } from './price-rows'
import type { PricedModels } from './priced-models'

const texts = messages.entryTable
const priceListFields = z.object({ rows: z.string().min(1, texts.empty) })

export type PriceListInput = z.input<typeof priceListFields>

export function priceListRules(models: PricedModels) {
  return priceListFields.transform(({ rows }, context) => {
    const { problems, prices } = readPrices(rows, models)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0 || prices.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    return { prices }
  })
}

export type PriceListOutput = z.output<ReturnType<typeof priceListRules>>
