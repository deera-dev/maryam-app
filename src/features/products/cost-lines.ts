import type { StaffBrand } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { recordedParts, type Source } from './cost-parts'
import type { CostGap, ProductCosts } from './cost-requests'

const texts = messages.productModelCost

export type CostLine = {
  id: string
  name: string
  amount: number | null
  gap?: CostGap | undefined
  detail?: string | undefined
  source?: Source | undefined
  isTotal?: boolean
}

export function eachPiece(total: number, divisor: number) {
  return divisor > 0 ? Math.round(total / divisor) : null
}

function partLines(cost: ProductCosts, modelId: string, brand: StaffBrand): CostLine[] {
  const divisor = cost.pieces || 1
  const unused = new Set([
    ...(cost.typed?.without_supplies && cost.supply_cost === 0 ? ['supply'] : []),
    ...(cost.typed?.without_finishing && cost.finishing_cost === 0 ? ['finishing'] : []),
  ])
  return recordedParts(cost, modelId, brand)
    .filter(({ gap, total }) => gap !== undefined || total > 0)
    .map(({ total, detail, source, gap, ...part }) => ({
      ...part,
      amount: eachPiece(total, divisor),
      gap: gap && cost.gaps.includes(gap) ? gap : undefined,
      detail: unused.has(part.id)
        ? texts.unused
        : joinFacts([
            texts.divided
              .replace('{total}', formatRupiah(total))
              .replace('{pieces}', formatPieces(divisor)),
            detail,
          ]),
      source: source || undefined,
    }))
}

function rejectLines({ reject_loss, rejected, passed }: ProductCosts): CostLine[] {
  if (!reject_loss) return []
  return [
    {
      id: 'rejected',
      name: texts.rejected,
      amount: reject_loss,
      detail: texts.rejectShare
        .replace('{rejected}', formatPieces(rejected))
        .replace('{passed}', formatPieces(passed)),
    },
  ]
}

function productionLines(cost: ProductCosts, modelId: string, brand: StaffBrand) {
  const known = cost.typed?.counts_known ? cost.typed.known_cost : null
  const lines: CostLine[] =
    known === null
      ? partLines(cost, modelId, brand).concat(rejectLines(cost))
      : [
          {
            id: 'known',
            name: texts.knownShort,
            amount: known,
            detail: texts.knownDetail,
          },
        ]
  if (cost.gaps.includes('fixed_cost')) {
    return lines.concat({
      id: 'fixed_cost',
      name: texts.fixedCosts,
      amount: null,
      gap: 'fixed_cost',
      source: brand.is_owner ? { to: '/settings/fixed-costs' } : undefined,
    })
  }
  return lines.concat(cost.fixed_costs.map((line) => ({ ...line, detail: texts.shared })))
}

export function costLines(
  cost: ProductCosts,
  modelId: string,
  brand: StaffBrand,
): CostLine[] {
  return [
    ...productionLines(cost, modelId, brand),
    {
      id: 'production',
      name: texts.production,
      amount: cost.production_cost,
      isTotal: true,
    },
    ...cost.store_costs.flatMap(({ id, name, added, unit_cost }) => [
      {
        id: `${id}-added`,
        name: texts.storeCost.replace('{store}', name),
        amount: added,
        detail: texts.shared,
      },
      {
        id,
        name: texts.inStore.replace('{store}', name),
        amount: unit_cost,
        isTotal: true,
      },
    ]),
  ]
}
