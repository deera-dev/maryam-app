import type { ProductCosts } from '@/features/products/cost-requests'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

export const sampleCosts: ProductCosts = {
  code: 'W-002-WLF',
  pieces: 10,
  passed: 0,
  rejected: 0,
  status: 'provisional',
  fabric_cost: 290_000,
  supply_cost: 480_000,
  sewing_cost: 100_000,
  lining_cost: 0,
  embroidery_cost: 0,
  finishing_cost: 30_000,
  total_cost: 900_000,
  unit_cost: 90_000,
  reject_loss: null,
  unpriced: 0,
  finishing_tasks: [
    { id: 'iron', name: 'Setrika', quantity: 10, amount: 20_000 },
    { id: 'fold', name: 'Lipat', quantity: 10, amount: 10_000 },
  ],
  reject_reasons: [],
  typed: null,
}

const listed = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null,
  photo_path: null,
  cut_on: '2026-12-01',
  pieces: 10,
  passed: 8,
  rejected: 2,
  status: 'final',
  fabric_cost: 290_000,
  supply_cost: 480_000,
  sewing_cost: 100_000,
  extra_cost: 50_000,
  finishing_cost: 30_000,
  total_cost: 950_000,
  unit_cost: 118_750,
  reject_loss: 23_750,
  unpriced: 0,
}

type Changes = { costs?: Partial<ProductCosts>; sees?: boolean }

export function openCosts(path: string, { costs = {}, sees = true }: Changes = {}) {
  const server = fakeMasters('fabrics', [], {
    roles: ['admin'],
    permissions: sees ? ['view_cost'] : [],
  })
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_product_costs': () => [[{ ...sampleCosts, ...costs }]],
    'POST /rest/v1/rpc/list_product_costs': () => [[listed]],
    'POST /rest/v1/rpc/save_product_costs': () => [null, 204],
  })
  return { server, user: openApp(path) }
}
