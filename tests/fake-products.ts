import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeCut } from './fake-cut'
import { fakeMasters } from './fake-masters'
import { journeyAnswers } from './fake-production'
import { stockAnswers } from './fake-stock'
import { openApp } from './fake-supabase'

const row = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null as string | null,
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  photo_path: 'brand/first/photo' as string | null,
  status: 'in_use',
  pieces: 1200,
  sizes: [
    { id: 'midi', name: 'Midi', price: 250_000 as number | null },
    { id: 'jumbo', name: 'Jumbo', price: 275_000 as number | null },
  ],
  level: 'in_stock' as string | null,
  quantity: 9 as number | null,
  places: [
    { id: 'warehouse', name: 'Gudang barang jadi', quantity: 7 },
    { id: 'store', name: 'Toko 1', quantity: 2 },
  ],
}
const twin = {
  ...row,
  id: 'twin',
  period_label: '25',
  photo_path: null,
  sizes: [{ id: 'midi', name: 'Midi', price: null }],
  level: 'not_stocked',
  quantity: null,
  places: [],
}

const older = { ...row, id: 'older', code: 'W-001-WLF' }

type Prices = { size_id: string; price: number | null }[]

export function openProducts(
  path: string,
  role: StaffRole = 'admin',
  price: number | null = null,
) {
  const server = fakeMasters('fabrics', [], { roles: [role] })
  let photoPath: string | null = 'brand/first/photo'
  let sizes = [
    { id: 'midi', name: 'Midi', price: 250_000 as number | null },
    { id: 'jumbo', name: 'Jumbo', price: null as number | null },
  ]
  const product = () => ({
    id: 'first',
    code: 'W-002-WLF',
    period_name: '2026',
    main_fabric_name: 'MJF 256 Wolfis',
    cut_on: '2026-12-20',
    photo_path: photoPath,
    archived_at: null,
    voided_at: null,
    prices: sizes,
    can_edit_photo: role === 'admin' || role === 'distribution',
    can_edit_prices: role === 'admin',
  })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    ...fakeCut(price),
    ...stockAnswers,
    ...journeyAnswers,
    'GET /rest/v1/sizes': () => [[{ id: 'midi', name: 'Midi' }]],
    'GET /rest/v1/locations': () => [
      [{ id: 'store', name: 'Toko 1', kind: 'store', archived_at: null }],
    ],
    'POST /rest/v1/rpc/list_products': () => [
      role === 'cutting'
        ? [{ ...row, level: null, quantity: null, places: [] }]
        : [row, twin, older],
    ],
    'POST /rest/v1/rpc/can_edit_prices': () => [role === 'admin'],
    'POST /rest/v1/rpc/get_price_list': () => [
      {
        sizes: [
          { id: 'midi', name: 'Midi' },
          { id: 'jumbo', name: 'Jumbo' },
          { id: 'kids', name: 'Anak' },
        ],
        models: [row, twin, older, { ...older, id: 'newest', code: 'W-003-WLF' }].map(
          ({ id, code, period_label, main_fabric_name, sizes: priced }) => ({
            id,
            code,
            period_label: code === row.code ? (period_label ?? '26') : null,
            fabric_name: main_fabric_name,
            sizes:
              id === 'newest' ? priced.map((size) => ({ ...size, price: null })) : priced,
          }),
        ),
      },
    ],
    'POST /rest/v1/rpc/save_price_list': () => [null, 204],
    'POST /rest/v1/rpc/get_product': () => [[product()]],
    'POST /rest/v1/rpc/set_product_photo': ({
      photo_id,
    }: {
      photo_id: string | null
    }) => {
      photoPath = photo_id && `brand/first/${photo_id}`
      return [null, 204]
    },
    'POST /rest/v1/rpc/copy_product_details': ({
      from_product_model_id,
    }: {
      from_product_model_id: string
    }) => {
      if (from_product_model_id === 'twin') {
        return [{ code: 'PD002', message: 'There is nothing to copy' }, 400]
      }
      sizes = sizes.map((size) => ({ ...size, price: size.price ?? 275_000 }))
      return [null, 204]
    },
    'POST /rest/v1/rpc/save_product_prices': ({ prices }: { prices: Prices }) => {
      sizes = sizes.map((size) => ({
        ...size,
        price: prices.find(({ size_id }) => size_id === size.id)?.price ?? null,
      }))
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
