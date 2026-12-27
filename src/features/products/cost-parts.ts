import type { LinkProps } from '@tanstack/react-router'
import { holdsRole, managesBrand, type StaffBrand } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { cutReaders, cuttingRecorders } from '@/shared/product-models/model-roles'
import type { CostGap, CostPart, ProductCosts } from './cost-requests'
import { finishingReaders, sewingReaders } from './cost-roles'

const texts = messages.productModelCost

export type Source = Pick<LinkProps, 'to' | 'params' | 'search'>
type Part = {
  id: CostPart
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

const cutTab = (modelId: string): Source => ({
  to: '/products/$modelId',
  params: { modelId },
  search: { tab: 'cut' },
})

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
  return holdsRole(brand, cutReaders) && cutTab(modelId)
}

function fabricSource(
  { gaps }: ProductCosts,
  modelId: string,
  brand: StaffBrand,
): Source | false {
  if (gaps.includes('fabric')) {
    return holdsRole(brand, cuttingRecorders) && { to: '/fabrics/cuts' }
  }
  return holdsRole(brand, cutReaders) && cutTab(modelId)
}

export function recordedParts(
  cost: ProductCosts,
  modelId: string,
  brand: StaffBrand,
): Part[] {
  const params = { modelId }
  return [
    {
      id: 'fabric',
      name: texts.fabric,
      total: cost.fabric_cost,
      gap: 'fabric',
      source: fabricSource(cost, modelId, brand),
    },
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
    {
      id: 'lining',
      name: texts.lining,
      total: cost.lining_cost,
      source:
        cost.records.lining.length > 0 && holdsRole(brand, cutReaders) && cutTab(modelId),
    },
    { id: 'embroidery', name: texts.embroidery, total: cost.embroidery_cost },
    {
      id: 'finishing',
      name: texts.finishing,
      total: cost.finishing_cost,
      gap: 'finishing',
      detail: describeTasks(cost),
      source: holdsRole(brand, finishingReaders) && { to: '/finishing/$modelId', params },
    },
    { id: 'other', name: texts.other, total: cost.other_cost },
  ]
}
