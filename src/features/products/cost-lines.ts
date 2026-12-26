import type { LinkProps } from '@tanstack/react-router'
import { holdsRole, managesBrand, type StaffBrand } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cutReaders, cuttingRecorders } from '@/shared/product-models/model-roles'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { CostGap, ProductCosts } from './cost-requests'
import { finishingReaders, sewingReaders } from './cost-roles'

const texts = messages.productModelCost

type Source = Pick<LinkProps, 'to' | 'params' | 'search'>
export type CostLine = {
  id: string
  name: string
  amount: number | null
  gap?: CostGap | undefined
  detail?: string | undefined
  source?: Source | undefined
  isTotal?: boolean
}

type Part = {
  id: string
  name: string
  total: number
  gap?: CostGap
  detail?: string
  source?: Source | false
}

function describeTasks({ finishing_tasks }: ProductCosts) {
  return finishing_tasks
    .map(({ name, amount }) => `${name} ${formatRupiah(amount)}`)
    .join(' · ')
}

function cuttingSource(
  { cutting_spreads, cutting_rate }: ProductCosts,
  modelId: string,
  brand: StaffBrand,
): Source | false {
  if (cutting_spreads === null) {
    return holdsRole(brand, cuttingRecorders) && { to: '/cutting/spreads' }
  }
  if (cutting_rate === null) {
    return managesBrand(brand) && { to: '/settings/cutting-rates' }
  }
  return (
    holdsRole(brand, cutReaders) && {
      to: '/products/$modelId',
      params: { modelId },
      search: { tab: 'cut' },
    }
  )
}

function recordedParts(cost: ProductCosts, modelId: string, brand: StaffBrand): Part[] {
  const params = { modelId }
  return [
    { id: 'fabric', name: texts.fabric, total: cost.fabric_cost, gap: 'fabric' },
    {
      id: 'supply',
      name: texts.supply,
      total: cost.supply_cost,
      gap: 'supply',
      source: managesBrand(brand) && { to: '/supplies/use', search: { model: modelId } },
    },
    {
      id: 'cutting',
      name: texts.cutting,
      total: cost.cutting_cost,
      gap: 'cutting',
      detail: cost.cutting_spreads
        ? messages.cuttingWage.spreads.replace('{amount}', String(cost.cutting_spreads))
        : '',
      source: cuttingSource(cost, modelId, brand),
    },
    {
      id: 'sewing',
      name: texts.sewing,
      total: cost.sewing_cost,
      gap: 'sewing',
      source: holdsRole(brand, sewingReaders) && { to: '/sewing/$modelId', params },
    },
    { id: 'lining', name: texts.lining, total: cost.lining_cost },
    { id: 'embroidery', name: texts.embroidery, total: cost.embroidery_cost },
    {
      id: 'finishing',
      name: texts.finishing,
      total: cost.finishing_cost,
      gap: 'finishing',
      detail: describeTasks(cost),
      source: holdsRole(brand, finishingReaders) && { to: '/finishing/$modelId', params },
    },
  ]
}

export function costDivisor({
  status,
  passed,
  pieces,
}: Pick<ProductCosts, 'status' | 'passed' | 'pieces'>) {
  return status === 'final' ? passed : pieces
}

export function eachPiece(total: number, divisor: number) {
  return divisor > 0 ? Math.round(total / divisor) : null
}

function productionLines(cost: ProductCosts, modelId: string, brand: StaffBrand) {
  const divisor = costDivisor(cost)
  const lines: CostLine[] = recordedParts(cost, modelId, brand)
    .filter(({ gap, total }) => gap !== undefined || total > 0)
    .map(({ total, detail, source, gap, ...part }) => ({
      ...part,
      amount: eachPiece(total, divisor),
      gap: gap && cost.gaps.includes(gap) ? gap : undefined,
      detail: joinFacts([
        texts.divided
          .replace('{total}', formatRupiah(total))
          .replace('{pieces}', formatPieces(divisor)),
        detail,
      ]),
      source: source || undefined,
    }))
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
