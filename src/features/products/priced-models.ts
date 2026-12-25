import { type Choice, createDirectory } from '@/shared/entry-table/directory'
import type { PriceList } from './price-list-requests'

export type ModelChoice = Choice & {
  code: string
  sizes: PriceList['models'][number]['sizes']
}

export function buildPricedModels({ sizes, models }: PriceList) {
  const used = new Set(models.flatMap((model) => model.sizes.map(({ id }) => id)))
  const choices = models.map(
    ({ id, code, period_label, fabric_name, sizes: ownSizes }): ModelChoice => ({
      id,
      code,
      label: period_label ? `${code} (${period_label})` : code,
      detail: fabric_name,
      names: [code, code.replace(/[^\p{L}\p{N}]/gu, '')],
      sizes: ownSizes,
    }),
  )
  return {
    ...createDirectory(choices),
    sizes: sizes.filter(({ id }) => used.has(id)),
  }
}

export type PricedModels = ReturnType<typeof buildPricedModels>
