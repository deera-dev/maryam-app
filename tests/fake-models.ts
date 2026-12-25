import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const row = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null as string | null,
  cutter_name: 'Wawan',
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  pieces: 1200,
  unit_cost: null as number | null,
  status: 'in_use',
}
const kept = {
  id: 'first',
  code: 'W-002-WLF',
  period_name: '2026',
  cutter_name: 'Wawan',
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
  pieces: 10,
  note: null,
  created_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  archived_at: null as string | null,
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
  can_void: true,
  own_void_until: '2026-12-25T07:35:00Z' as string | null,
  results: [
    {
      id: 'black',
      name: '1 · Hitam',
      quantity: 10,
      sizes: [
        { id: 'midi', name: 'Midi', quantity: 7 },
        { id: 'jumbo', name: 'Jumbo', quantity: 3 },
      ],
    },
  ],
}

const cost = {
  pieces: 10,
  fabric_cost: 290_000,
  supply_cost: 480_000,
  total_cost: 770_000,
  unit_cost: 77_000,
}
const supplyUsage = (price: number | null) => ({
  id: 'usage',
  product_model_id: 'first',
  model_code: 'W-002-WLF',
  supply_id: 'white',
  supply_name: 'Benang putih',
  unit: 'roll',
  quantity: 40,
  used_on: '2026-12-21',
  note: 'Jahitan samping',
  created_by_name: 'Rina',
  can_void: true,
  own_void_until: null,
  sources: [
    {
      purchase_id: 'bl-2',
      document_number: 'BL-2612-0002',
      quantity: 40,
      total_price: price && 480_000,
    },
  ],
})

export function openModels(
  path: string,
  role: StaffRole = 'admin',
  price: number | null = null,
) {
  let model = kept
  const server = fakeMasters('fabrics', [], { roles: [role] })
  const usage = {
    id: 'usage',
    purchase_id: 'bl-1',
    code: 'BL-2612-0001-1',
    name: 'MJF 256 Wolfis',
    detail: '1 Hitam',
    unit: 'yard',
    quantity: 14.5,
    unit_price: price,
    total_price: price,
  }
  const entry = {
    action: 'create',
    before_data: null,
    hidden_columns: [],
    names: { black: '1 Hitam', midi: 'Midi', lot: 'BL-2612-0001-1' },
    staff_name: 'Rina',
    occurred_at: '2026-12-25T07:20:00Z',
    reason: null,
    permission_granted_by: null,
  }
  const usages = [supplyUsage(price)]
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'GET /rest/v1/sizes': () => [[{ id: 'midi', name: 'Midi' }]],
    'POST /rest/v1/rpc/list_product_models': () => [
      [
        row,
        { ...row, id: 'twin', period_label: '25', unit_cost: 45_000, status: 'archived' },
      ],
    ],
    'POST /rest/v1/rpc/get_product_model': () => [[{ ...model, usages: [usage] }]],
    'POST /rest/v1/rpc/list_record_history': () => [
      [
        {
          ...entry,
          id: 2,
          source_table: 'cutting_results',
          after_data: { fabric_colorway_id: 'black', size_id: 'midi', quantity: 7 },
        },
        {
          ...entry,
          id: 3,
          source_table: 'supply_usages',
          action: 'void',
          before_data: { voided_at: null },
          after_data: { voided_at: 'x', void_reason: 'Salah' },
        },
        {
          ...entry,
          id: 1,
          source_table: 'fabric_usages',
          after_data: { fabric_lot_id: 'lot', quantity: 14.5 },
        },
      ],
    ],
    'POST /rest/v1/rpc/get_product_model_cost': () => [price ? [cost] : []],
    'POST /rest/v1/rpc/list_supply_usages': () => [usages],
    'POST /rest/v1/rpc/void_supply_usage': () => {
      usages.pop()
      return [null, 204]
    },
    'POST /rest/v1/rpc/set_product_model_archived': ({
      archived,
    }: {
      archived: boolean
    }) => {
      model = { ...model, archived_at: archived ? '2026-12-25T07:20:00Z' : null }
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_cutting': ({ reason }: { reason: string }) => {
      model = {
        ...model,
        voided_at: '2026-12-25T07:25:00Z',
        voided_by_name: 'Rina',
        void_reason: reason,
        can_void: false,
      }
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
