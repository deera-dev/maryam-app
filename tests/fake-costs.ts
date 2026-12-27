import type { CostGap, ProductCosts } from '@/features/products/cost-requests'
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
  cutting_cost: 40_000,
  cutting_spreads: 2,
  cutting_rate: 4_000,
  sewing_cost: 60_000,
  lining_cost: 0,
  embroidery_cost: 0,
  finishing_cost: 30_000,
  other_cost: 0,
  total_cost: 900_000,
  unit_cost: 90_000,
  reject_loss: null,
  unpriced: 0,
  fixed_cost: 4_700,
  production_cost: 94_700,
  cost_so_far: 94_700,
  gaps: [],
  fixed_costs: [
    { id: 'power', name: 'Listrik', amount: 1_200 },
    { id: 'pay', name: 'Gaji', amount: 3_500 },
  ],
  store_costs: [{ id: 'shop', name: 'Toko Satu', added: 2_300, unit_cost: 97_000 }],
  finishing_tasks: [
    { id: 'iron', name: 'Setrika', quantity: 10, amount: 20_000 },
    { id: 'fold', name: 'Lipat', quantity: 10, amount: 10_000 },
  ],
  reject_reasons: [],
  main_fabric: { name: 'Wolfis', unit: 'yard', price: null },
  records: {
    fabric: [
      {
        name: 'Wolfis',
        unit: 'yard',
        quantity: 14.5,
        unit_price: 20_000,
        total: 290_000,
        is_lining: false,
        color: 'Hitam',
      },
    ],
    supply: [{ name: 'Kancing', unit: 'piece', quantity: 60, total: 480_000 }],
    sewing: [{ rate: 6_000, quantity: 10 }],
  },
  items: [],
  typed: null,
}

export const listed = {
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
  cutting_cost: 40_000,
  sewing_cost: 60_000,
  extra_cost: 50_000,
  finishing_cost: 30_000,
  total_cost: 950_000,
  unit_cost: 118_750,
  reject_loss: 23_750,
  unpriced: 0,
  fixed_cost: 4_700,
  production_cost: 123_450 as number | null,
  cost_so_far: 123_450,
  gaps: [] as CostGap[],
  store_costs: [
    { id: 'shop', name: 'Toko Satu', added: 2_300, unit_cost: 125_750 as number | null },
    { id: 'stall', name: 'Toko Dua', added: 1_000, unit_cost: 124_450 },
  ],
}

type Changes = {
  costs?: Partial<ProductCosts>
  row?: Partial<typeof listed>
  sees?: boolean
  names?: {
    part: string
    name: string
    price: number | null
    unit?: string | null
    is_lining?: boolean
  }[]
}

export function openCosts(
  path: string,
  { costs = {}, row = {}, sees = true, names = [] }: Changes = {},
) {
  const server = fakeMasters('fabrics', [], {
    roles: ['admin'],
    permissions: sees ? ['view_cost'] : [],
  })
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_product_costs': () => [[{ ...sampleCosts, ...costs }]],
    'POST /rest/v1/rpc/list_product_costs': () => [[{ ...listed, ...row }]],
    'POST /rest/v1/rpc/preview_product_costs': () => [{ ...sampleCosts, ...costs }],
    'POST /rest/v1/rpc/list_cost_names': () => [
      names.map((name) => ({ unit: null, is_lining: false, ...name })),
    ],
    'POST /rest/v1/rpc/save_product_costs': () => [null, 204],
  })
  return { server, user: openApp(path) }
}
