import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const lot = (changes: Record<string, unknown> = {}) => ({
  id: 'lot-1',
  purchase_id: 'bl-1',
  code: 'BL-2612-0001-1',
  fabric_name: 'MJF 256 Wolfis',
  colorway_name: '1 Hitam',
  unit: 'yard',
  quantity: 20,
  remaining: 20,
  supplier_name: 'Toko Kain',
  purchased_on: '2026-12-20',
  payment: 'cash',
  price_per_unit: 20_000,
  total_price: 400_000,
  voided_at: null,
  is_unpriced: false,
  ...changes,
})

export function openFabrics(
  path: string,
  unit: 'yard' | 'panel' = 'yard',
  last: unknown = null,
) {
  const wolfis = {
    id: 'wolfis',
    name: 'Wolfis',
    vendor_code: 'MJF 256',
    unit,
    supplier_id: 'cotton',
    remaining: 15.5,
    colors: [],
    archived_at: null,
    short_code: 'WLF',
    fabric_colorways: [
      { id: 'w2', code: '2', colors: { name: 'Putih' }, archived_at: null },
      { id: 'w1', code: '1', colors: { name: 'Hitam' }, archived_at: null },
      { id: 'w3', code: '3', colors: { name: 'Merah' }, archived_at: 'x' },
    ],
  }
  const server = fakeMasters('fabrics', [wolfis], { roles: ['fabric_warehouse'] })
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'POST /rest/v1/rpc/get_fabric_stock': () => [[]],
    'POST /rest/v1/rpc/suggest_short_codes': () => [['VLP']],
    'POST /rest/v1/rpc/get_last_fabric_purchase': () => [last ? [last] : []],
    'POST /rest/v1/rpc/preview_fabric_receipt': () => [
      { yards: 30.5, panels: 0, total_price: 610_000 },
    ],
    'POST /rest/v1/rpc/record_opening_fabrics': () => ['SA-2612-0001'],
    'GET /rest/v1/fabric_lots': () => [[{ fabric_colorway_id: 'w2', purchases: {} }]],
    'POST /rest/v1/rpc/receive_fabrics': () => ['BL-2612-0001'],
    'POST /rest/v1/rpc/get_purchase': () => [[]],
    'POST /rest/v1/rpc/list_fabric_lots': () => [
      [lot(), lot({ id: 'lot-2', remaining: 5, payment: 'credit', total_price: null })],
    ],
    'POST /rest/v1/rpc/get_fabric_capital': () => [[]],
  })
  return { server, user: openApp(path) }
}
