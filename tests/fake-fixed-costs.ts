import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const shop = { location_id: 'shop', location_name: 'Toko Satu' }
const production = { location_id: null, location_name: null }

export const sampleSheet = {
  id: 'sheet',
  starts_on: '2026-12-01',
  ends_on: null as string | null,
  rounding_step: 500,
  status: 'current',
  production_total: 4_700,
  lines: [
    {
      id: 'cut',
      name: 'Listrik',
      ...production,
      yearly_total: null as number | null,
      yearly_pieces: null as number | null,
      amount: 1_200,
    },
    {
      id: 'pay',
      name: 'Gaji',
      ...production,
      yearly_total: 1_000_000,
      yearly_pieces: 300,
      amount: 3_500,
    },
    {
      id: 'rent',
      name: 'Sewa',
      ...shop,
      yearly_total: null,
      yearly_pieces: null,
      amount: 2_000,
    },
  ],
  stores: [],
  model_count: 12,
  changed_final_count: 0,
  created_at: '2026-12-01T03:00:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
}

type Sheet = typeof sampleSheet
type Changes = {
  current?: Sheet | null
  opened?: Partial<Sheet>
  finals?: number
  isOwner?: boolean
}
type Previewed = { lines: { amount: number | null; location_id: string | null }[] }
type Asked = { fixed_cost_sheet_id?: string }

export function openFixedCosts(
  path: string,
  { current = sampleSheet, opened = {}, finals = 0, isOwner = true }: Changes = {},
) {
  const server = fakeMasters('sizes', [], {
    is_owner: isOwner,
    roles: isOwner ? [] : ['admin'],
    permissions: ['view_cost'],
  })
  Object.assign(server.state.answers, {
    'GET /rest/v1/locations': () => [[{ id: 'shop', name: 'Toko Satu' }]],
    'GET /rest/v1/product_models': () => [[{ cut_on: '2026-10-26' }]],
    'POST /rest/v1/rpc/get_fixed_costs': ({ fixed_cost_sheet_id: id }: Asked) => [
      id ? [{ ...sampleSheet, ...opened }] : current ? [current] : [],
    ],
    'POST /rest/v1/rpc/list_fixed_cost_sheets': () => [
      [
        {
          id: 'sheet',
          starts_on: '2026-12-01',
          ends_on: null,
          status: 'current',
          names: 'Listrik, Gaji, Sewa',
          production_total: 4_700,
          store_total: 2_000,
          created_by_name: 'Rina',
        },
      ],
    ],
    'POST /rest/v1/rpc/preview_fixed_costs': ({ lines }: Previewed) => {
      const amounts = lines.map(({ amount }) => amount ?? 3_500)
      const inStore = lines.findIndex(({ location_id }) => location_id !== null)
      return [
        {
          amounts,
          production_total: amounts
            .filter((_, index) => index !== inStore)
            .reduce((total, amount) => total + amount, 0),
          stores:
            inStore < 0
              ? []
              : [{ id: 'shop', name: 'Toko Satu', added: amounts[inStore] }],
          model_count: 12,
          changed_final_count: finals,
        },
      ]
    },
    'POST /rest/v1/rpc/save_fixed_costs': () => ['sheet'],
    'POST /rest/v1/rpc/void_fixed_cost_sheet': () => [null, 204],
  })
  return { server, user: openApp(path) }
}
