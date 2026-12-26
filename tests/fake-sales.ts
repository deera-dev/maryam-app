import type { StaffBrand } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const color = (id: string, name: string, quantity: number) => ({ id, name, quantity })
const midi = {
  id: 'midi',
  name: 'Midi',
  price: 250_000 as number | null,
  quantity: 5,
  set_count: 1,
  colors: [
    color('black-midi', '1 · Hitam', 4),
    color('white-midi', '2 · Putih', 1),
    color('blue-midi', '3 · Biru', 0),
  ].filter(({ quantity }) => quantity > 0),
}
const jumbo = {
  id: 'jumbo',
  name: 'Jumbo',
  price: null as number | null,
  quantity: 2,
  set_count: 0,
  colors: [color('black-jumbo', '1 · Hitam', 2)],
}
const models = [
  {
    id: 'first',
    code: 'W-002-WLF',
    period_label: null as string | null,
    photo_path: null as string | null,
    sold_today: 6,
    sizes: [midi, jumbo],
  },
  {
    id: 'second',
    code: 'W-003-WLF',
    period_label: '2026',
    photo_path: null,
    sold_today: 0,
    sizes: [{ ...midi, colors: [color('red-midi', '4 · Merah', 3)] }],
  },
]
const store = (id: string, name: string) => ({
  id,
  name,
  kind: 'store',
  address: 'Blok A',
  archived_at: null,
})

export const sampleSale = () => ({
  id: 'sale',
  location_id: 'store',
  location_name: 'Toko 1',
  location_address: 'Blok A',
  document_number: 'ST-2612-0001',
  status: 'paid',
  customer_name: 'Ani' as string | null,
  payment_method: 'cash',
  account_name: 'Laci Toko 1',
  pieces: 3,
  subtotal: 750_000,
  discount: 50_000,
  total: 700_000,
  refunded: 0,
  cash_received: 800_000 as number | null,
  change: 100_000 as number | null,
  created_at: '2026-12-26T03:20:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
  can_void: true,
  own_void_until: '2026-12-26T03:35:00Z',
  can_return: true,
  lines: [
    {
      line_number: 1,
      unit: 'color_set',
      code: 'W-002-WLF',
      period_label: '',
      size_name: 'Midi',
      price: 250_000,
      listed_price: 260_000 as number | null,
      quantity: 2,
      set_count: 1 as number | null,
      amount: 500_000,
      items: ['1 · Hitam', '2 · Putih'].map((color_name) => ({
        id: color_name,
        color_name,
        plain_color_name: color_name.slice(4),
        quantity: 1,
        returned: 0,
      })),
    },
    {
      line_number: 2,
      unit: 'single_piece',
      code: 'W-003-WLF',
      period_label: '',
      size_name: 'Midi',
      price: 250_000,
      listed_price: 250_000,
      quantity: 1,
      set_count: null,
      amount: 250_000,
      items: [
        {
          id: 'red',
          color_name: '4 · Merah',
          plain_color_name: 'Merah',
          quantity: 1,
          returned: 0,
        },
      ],
    },
  ],
  returns: [] as unknown[],
})

type Setup = {
  brand?: Partial<StaffBrand>
  own?: string[]
  sale?: Partial<ReturnType<typeof sampleSale>>
}

export function openSales(
  path: string,
  { brand = { roles: ['cashier'] }, own = ['store'], sale = {} }: Setup = {},
) {
  const server = fakeMasters('locations', [], brand)
  const opened = { ...sampleSale(), ...sale }
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'GET /rest/v1/sizes': () => [[{ id: 'midi', name: 'Midi' }]],
    'GET /rest/v1/locations': (_body: never, query: URLSearchParams) => [
      [store('store', 'Toko 1'), store('other', 'Toko 2')].filter(
        ({ id }) => (query.get('id') ?? `eq.${id}`) === `eq.${id}`,
      ),
    ],
    'GET /rest/v1/staff_locations': () => [own.map((location_id) => ({ location_id }))],
    'POST /rest/v1/rpc/list_sellable_models': ({ search }: { search: string }) => [
      models.filter(({ code }) => code.toLowerCase().includes(search.toLowerCase())),
    ],
    'POST /rest/v1/rpc/record_sale': () => [null, 204],
    'POST /rest/v1/rpc/get_sale': () => [[opened]],
    'POST /rest/v1/rpc/list_sales': () => [
      [opened, { ...opened, id: 'plain', customer_name: null, status: 'voided' }],
    ],
    'POST /rest/v1/rpc/list_sale_staff': () => [[{ id: 'rina', name: 'Rina' }]],
    'POST /rest/v1/rpc/void_sale': () => {
      Object.assign(opened, {
        status: 'voided',
        can_void: false,
        voided_at: '2026-12-26T03:25:00Z',
        voided_by_name: 'Rina',
        void_reason: 'Salah barang',
      })
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
