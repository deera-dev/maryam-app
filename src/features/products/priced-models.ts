import { createDirectory } from '@/shared/entry-table/directory'
import { type ModelChoice, modelChoice } from '@/shared/product-models/model-choices'
import type { PriceList } from './price-list-requests'

type PricedChoice = ModelChoice & { sizes: PriceList['models'][number]['sizes'] }

export function buildPricedModels({ sizes, models }: PriceList) {
  const used = new Set(models.flatMap((model) => model.sizes.map(({ id }) => id)))
  return {
    ...createDirectory(
      models.map(
        (model): PricedChoice => ({ ...modelChoice(model), sizes: model.sizes }),
      ),
    ),
    sizes: sizes.filter(({ id }) => used.has(id)),
  }
}

export type PricedModels = ReturnType<typeof buildPricedModels>
