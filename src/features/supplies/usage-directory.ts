import { createDirectory } from '@/shared/entry-table/directory'
import { formatDay } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { formatPieces } from '@/shared/stock/stock-lines'
import { buildSupplyDirectory } from './supply-directory'
import type { UsageChoices } from './usage-requests'

export function usageDirectory({ supplies, models, stock }: UsageChoices) {
  return {
    supplies: buildSupplyDirectory(supplies),
    left: new Map(stock.map(({ id, remaining }) => [id, remaining])),
    models: createDirectory(
      models.map(({ id, code, cut_on, pieces, has_supplies }) => ({
        id,
        label: code,
        detail: joinFacts([formatDay(cut_on), formatPieces(pieces)]),
        names: [code.replace(/[^\p{L}\p{N}]/gu, '')],
        pieces,
        hasSupplies: has_supplies,
      })),
    ),
  }
}

export type UsageDirectory = ReturnType<typeof usageDirectory>
