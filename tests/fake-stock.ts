import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { minimumAnswers } from './fake-minimums'
import { openApp } from './fake-supabase'

const midi = { id: 'midi', name: 'Midi' }
const jumbo = { id: 'jumbo', name: 'Jumbo' }
const lines = [
  { name: '1 · Hitam', quantity: 5, sizes: [{ ...midi, quantity: 5 }] },
  {
    name: '2 · Putih',
    quantity: 4,
    sizes: [
      { ...midi, quantity: 3 },
      { ...jumbo, quantity: 1 },
    ],
  },
]
const movement = {
  id: 'in',
  product_model_id: 'first',
  model_code: 'W-002-WLF',
  period_label: null,
  location_name: 'Gudang barang jadi',
  source_type: 'opening_stock',
  source_id: 'opening',
  document_number: null,
  is_reversal: false,
  quantity: 9,
  moved_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  lines,
}
const model = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null,
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  quantity: 9,
}
export const stockAnswers = {
  'POST /rest/v1/rpc/get_product_stock': () => [
    [
      {
        id: 'first',
        code: 'W-002-WLF',
        period_name: '2026',
        main_fabric_name: 'MJF 256 Wolfis',
        quantity: 9,
        set_count: 3,
        places: [
          {
            id: 'warehouse',
            name: 'Gudang barang jadi',
            quantity: 9,
            set_count: 3,
            sizes: [
              {
                ...midi,
                quantity: 8,
                set_count: 3,
                colors: [
                  { id: 'a', name: '1 · Hitam', quantity: 5, is_missing: false },
                  { id: 'b', name: '2 · Putih', quantity: 3, is_missing: true },
                ],
              },
            ],
          },
        ],
      },
    ],
  ],
  ...minimumAnswers,
  'POST /rest/v1/rpc/count_goods_in_transit': () => [4],
  'POST /rest/v1/rpc/list_stock_movements': () => [
    [
      movement,
      { ...movement, id: 'out', quantity: -9, is_reversal: true },
      {
        ...movement,
        id: 'made',
        source_type: 'production',
        document_number: 'FN-2612-0001',
      },
    ],
  ],
}
const item = (color: string, name: string, size: typeof midi, quantity = 0) => ({
  id: `${color}-${size.id}`,
  colorway_id: color,
  color_id: null,
  color_name: name,
  size_id: size.id,
  size_name: size.name,
  quantity,
})
export const cutItems = [
  item('black', '1 · Hitam', midi, 5),
  item('black', '1 · Hitam', jumbo),
  item('white', '2 · Putih', midi, 3),
]

const listed = {
  period_label: null as string | null,
  fabric_name: 'Wolfis',
  is_cut: true,
  opened_location_ids: [] as string[],
  colorways: [
    { id: 'black', name: '1 · Hitam', plain_name: 'Hitam', size_ids: ['midi', 'jumbo'] },
    { id: 'white', name: '2 · Putih', plain_name: 'Putih', size_ids: ['midi'] },
  ],
}
const openingSheet = {
  sizes: [midi, jumbo],
  colors: [
    { id: 'black-color', name: 'Hitam' },
    { id: 'white-color', name: 'Putih' },
  ],
  cutters: [{ id: 'wawan', initials: 'W' }],
  fabrics: [{ id: 'wolfis', short_code: 'WLF' }],
  models: [
    { ...listed, id: 'first', code: 'W-002-WLF', opened_location_ids: ['store'] },
    { ...listed, id: 'third', code: 'W-003-WLF' },
    { ...listed, id: 'old', code: 'W-120-WLF', is_cut: false, colorways: [] },
  ],
}

export function openStock(path: string, role: StaffRole = 'distribution') {
  const server = fakeMasters('locations', [], { roles: [role] })
  let voided = false
  const opening = () => ({
    id: 'opening',
    product_model_id: 'first',
    model_code: 'W-002-WLF',
    period_name: '2026',
    location_name: 'Gudang barang jadi',
    quantity: 9,
    note: 'Rak dua',
    created_at: '2026-12-25T07:20:00Z',
    created_by_name: 'Rina',
    voided_at: voided ? '2026-12-25T07:25:00Z' : null,
    voided_by_name: voided ? 'Rina' : null,
    void_reason: voided ? 'Salah lokasi' : null,
    can_void: !voided,
    own_void_until: null,
    lines,
  })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'GET /rest/v1/fabrics': () => [[{ id: 'wolfis', name: 'Wolfis', archived_at: null }]],
    'GET /rest/v1/sizes': () => [[midi, jumbo]],
    'GET /rest/v1/locations': () => [
      [
        {
          id: 'warehouse',
          name: 'Gudang barang jadi',
          kind: 'finished_goods_warehouse',
          archived_at: null,
        },
        { id: 'store', name: 'Toko 1', kind: 'store', archived_at: null },
      ],
    ],
    'GET /rest/v1/product_models': (_body: never, query: URLSearchParams) => [
      [
        { id: 'first', code: 'W-002-WLF' },
        { id: 'old', code: 'W-124-WLF' },
      ].filter(({ id }) => query.get('id') === `eq.${id}`),
    ],
    ...stockAnswers,
    'POST /rest/v1/rpc/list_stock_models': () => [
      [model, { ...model, id: 'old', code: 'W-124-WLF', quantity: 0 }],
    ],
    'POST /rest/v1/rpc/list_model_items': ({
      product_model_id,
    }: {
      product_model_id: string
    }) => [product_model_id === 'first' ? cutItems : []],
    'POST /rest/v1/rpc/list_opening_stock': () => [
      [{ ...opening(), period_label: null, status: 'recorded' }],
    ],
    'POST /rest/v1/rpc/get_opening_stock': () => [[opening()]],
    'POST /rest/v1/rpc/get_opening_sheet': () => [openingSheet],
    'POST /rest/v1/rpc/record_opening_stocks': () => [null, 204],
    'POST /rest/v1/rpc/void_opening_stock': () => {
      voided = true
      return [null, 204]
    },
    'POST /rest/v1/rpc/record_past_model': () => ['W-124-WLF'],
  })
  return { server, user: openApp(path) }
}
