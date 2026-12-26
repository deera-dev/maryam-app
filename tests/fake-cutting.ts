import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

export const fakeFabric = (id: string, name: string, unit = 'yard') => ({
  id,
  name,
  unit,
  vendor_code: null,
  short_code: name.slice(0, 3).toUpperCase(),
  remaining: 18,
  colors: [],
  archived_at: null as string | null,
  fabric_colorways: [],
})
const lots = [
  { lot_id: 'old', code: 'BL-1', purchased_on: '2026-12-01', remaining: 10 },
  { lot_id: 'new', code: 'BL-2', purchased_on: '2026-12-20', remaining: 8 },
]

type Usage = {
  colorway_id: string
  quantity?: number
  lots?: { lot_id: string; quantity: number }[]
}
type PreviewBody = { usages: Usage[]; main_fabric_id?: string; short_code?: string }

function fakePreview({ usages, main_fabric_id, short_code }: PreviewBody) {
  const main = main_fabric_id ?? usages[0]?.colorway_id.split('-')[0]
  return [
    {
      fabric_id: main ?? null,
      fabric_short_code: short_code?.toUpperCase() ?? main?.slice(0, 3).toUpperCase(),
      code: `W-001-${short_code?.toUpperCase() ?? 'WOL'}`,
      colorways: usages.map(({ colorway_id, quantity = 0, lots: chosen }) => ({
        colorway_id,
        wanted: quantity,
        missing: Math.max(0, quantity - 18),
        lots: lots.map((lot, index) => ({
          ...lot,
          quantity: chosen
            ? (chosen.find(({ lot_id }) => lot_id === lot.lot_id)?.quantity ?? 0)
            : Math.min(lot.remaining, Math.max(0, quantity - index * 10)),
        })),
      })),
    },
  ]
}

export function fakeCuttingAnswers(rows: ReturnType<typeof fakeFabric>[]) {
  return {
    'GET /rest/v1/fabrics': (_body: never, query: URLSearchParams) => [
      query.has('id') ? rows.filter(({ id }) => query.get('id') === `eq.${id}`) : rows,
    ],
    'GET /rest/v1/sizes': () => [
      [
        { id: 'midi', name: 'Midi' },
        { id: 'jumbo', name: 'Jumbo' },
      ],
    ],
    'POST /rest/v1/rpc/get_fabric_stock': ({ fabric_id }: { fabric_id: string }) => [
      [
        { colorway_id: `${fabric_id}-1`, code: '1', color_name: 'Hitam', remaining: 18 },
        { colorway_id: `${fabric_id}-2`, code: '2', color_name: 'Putih', remaining: 5 },
        { colorway_id: `${fabric_id}-3`, code: '3', color_name: 'Merah', remaining: 0 },
      ],
    ],
    'POST /rest/v1/rpc/preview_cutting': fakePreview,
    'POST /rest/v1/rpc/find_cutting_rates': () => [
      [
        { spreads: 2, amount: 4000 },
        { spreads: 3, amount: 5000 },
      ],
    ],
    'POST /rest/v1/rpc/record_cutting': () => ['W-001-WOL'],
    'POST /rest/v1/rpc/get_product_model': () => [[]],
  }
}

export const recordedCut = {
  id: 'model',
  code: 'W-001-WOL',
  cutter_id: 'wawan',
  main_fabric_id: 'wolfis',
  cut_on: '2026-12-20',
  note: 'Catatan lama' as string | null,
  spreads: 2 as number | null,
  own_rate: null as number | null,
  is_voided: false,
  is_uncolored: false,
  usages: [
    { colorway_id: 'wolfis-1', lot_id: 'old', quantity: 10 },
    { colorway_id: 'wolfis-1', lot_id: 'new', quantity: 4.5 },
    { colorway_id: 'wolfis-3', lot_id: 'old', quantity: 2 },
  ].map((usage) => ({ ...usage, fabric_id: 'wolfis', unit: 'yard' })),
  results: [
    { id: 'wolfis-1', sizes: [{ id: 'midi', quantity: 7 }] },
    { id: 'wolfis-3', sizes: [{ id: 'jumbo', quantity: 2 }] },
  ],
}

export function openCorrection(cut: Partial<typeof recordedCut> | null = {}) {
  const opened = openCutting(undefined, '/products/model/correct')
  Object.assign(opened.server.state.answers, {
    'POST /rest/v1/rpc/get_cutting': () => [cut && { ...recordedCut, ...cut }],
    'POST /rest/v1/rpc/correct_cutting': () => [null, 204],
  })
  return opened
}

export function openCutting(
  rows = [fakeFabric('wolfis', 'Wolfis'), fakeFabric('puring', 'Puring')],
  path = '/cutting',
) {
  const server = fakeMasters('fabrics', rows, { roles: ['cutting'] })
  Object.assign(server.state.answers, choiceAnswers, fakeCuttingAnswers(rows))
  return { server, user: openApp(path) }
}
