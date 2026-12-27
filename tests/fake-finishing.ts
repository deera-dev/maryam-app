import type { StaffRole } from '@/shared/current-staff'
import { fakeFinishingWork } from './fake-finishing-work'
import { openStock } from './fake-stock'

type Body = Record<string, unknown>
type Quantities = { product_item_id: string; quantity: number }[]

const item = (id: string, color_name: string, size_name: string, remaining: number) => ({
  id,
  color_name,
  size_id: size_name.toLowerCase(),
  size_name,
  cut: remaining + 1,
  arrived: remaining,
  remaining,
  in_repair: 0,
  rejected: 0,
  on_its_way: 0,
  received: 0,
})

export function openFinishing(
  path: string,
  role: StaffRole = 'finishing',
  changes: { status?: 'sent' | 'received' | 'voided'; otherCode?: string } = {},
) {
  const opened = openStock(path, role)
  const items = [
    item('black-midi', '1 · Hitam', 'Midi', 12),
    item('white-midi', '2 · Putih', 'Midi', 8),
  ]
  const tasks = [
    { id: 'iron', name: 'Setrika', done: 5, rate: 500 as number | null },
    { id: 'button', name: 'Pasang kancing', done: 0, rate: null },
  ]
  const state = {
    status: changes.status ?? 'sent',
    tasks,
    received: [5, 3] as (number | null)[],
    rates: [
      {
        id: 'base',
        finishing_task_id: 'iron',
        task_name: 'Setrika',
        product_model_id: null as string | null,
        model_code: null as string | null,
        amount: 500 as number | null,
        effective_from: '2026-12-01',
        is_upcoming: false,
        is_past: false,
      },
      {
        id: 'special',
        finishing_task_id: 'iron',
        task_name: 'Setrika',
        product_model_id: 'first',
        model_code: 'W-002-WLF',
        amount: 750,
        effective_from: '2030-01-05',
        is_upcoming: true,
        is_past: false,
      },
    ],
  }
  const model = {
    id: 'first',
    brand_id: 'brand',
    code: 'W-002-WLF',
    period_name: '2026',
    period_label: null,
    photo_path: null,
    main_fabric_name: 'MJF 256 Wolfis',
    cut_on: '2026-12-20',
    last_arrived_on: '2026-12-24',
    cut: 22,
    arrived: 20,
    remaining: 20,
    in_repair: 0,
    rejected: 0,
    on_its_way: 0,
    received: 0,
    stage: 'at_finishing',
    items,
    tasks,
  }
  const isReceived = () => state.status === 'received'
  const batch = () => ({
    id: 'batch',
    brand_id: 'brand',
    document_number: 'SF-2612-0001',
    location_name: 'Gudang barang jadi',
    model_codes: 'W-002-WLF',
    quantity: 8,
    received_quantity: isReceived() ? 7 : null,
    status: state.status,
    note: 'Dua karung',
    created_at: '2026-12-25T07:20:00Z',
    created_by_name: 'Rina',
    received_at: isReceived() ? '2026-12-25T08:00:00Z' : null,
    received_by_name: 'Tuti',
    voided_at: state.status === 'voided' ? '2026-12-25T08:10:00Z' : null,
    voided_by_name: 'Rina',
    void_reason: 'Salah hitung',
    can_receive: state.status === 'sent' && role !== 'finishing',
    can_void: state.status !== 'voided',
    own_void_until: null,
    items: items.map(({ id, color_name, size_id, size_name }, index) => ({
      id,
      model_id: index > 0 && changes.otherCode ? 'second' : 'first',
      model_code: (index > 0 && changes.otherCode) || 'W-002-WLF',
      color_name,
      size_id,
      size_name,
      quantity: [5, 3][index],
      received: isReceived() ? state.received[index] : null,
    })),
  })
  Object.assign(opened.server.state.answers, {
    'GET /rest/v1/finishing_tasks': () => [
      [{ id: 'iron', name: 'Setrika', archived_at: null }],
    ],
    'POST /rest/v1/rpc/list_finishing_tasks': () => [
      tasks.map(({ id, name, rate }) => ({ id, name, amount: rate, archived_at: null })),
    ],
    'POST /rest/v1/rpc/save_finishing_task': () => [null, 204],
    'POST /rest/v1/rpc/set_finishing_task_archived': () => [null, 204],
    'POST /rest/v1/rpc/order_finishing_tasks': ({ finishing_task_ids }: Body) => {
      const ids = finishing_task_ids as string[]
      tasks.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
      return [null, 204]
    },
    'POST /rest/v1/rpc/list_finishing_rates': ({ only_model_id }: Body) => [
      state.rates.filter(
        ({ product_model_id }) => !only_model_id || product_model_id === only_model_id,
      ),
    ],
    'POST /rest/v1/rpc/save_finishing_rates': () => [null, 204],
    'POST /rest/v1/rpc/correct_finishing_rate': () => [null, 204],
    'POST /rest/v1/rpc/cancel_finishing_rate': ({ finishing_rate_id }: Body) => {
      state.rates = state.rates.filter(({ id }) => id !== finishing_rate_id)
      return [null, 204]
    },
    'POST /rest/v1/rpc/list_product_models': () => [[model]],
    'POST /rest/v1/rpc/list_finishing_models': () => [[model]],
    'POST /rest/v1/rpc/get_finishing_model': () => [[model]],
    ...fakeFinishingWork(),
    'POST /rest/v1/rpc/list_finishing_batches': () => [[batch()]],
    'POST /rest/v1/rpc/get_finishing_batch': () => [[batch()]],
    'POST /rest/v1/rpc/hand_over_finished_goods': () => [null, 204],
    'POST /rest/v1/rpc/receive_finishing_batch': ({ received }: Body) => {
      state.received = (received as Quantities).map(({ quantity }) => quantity)
      state.status = 'received'
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_finishing_batch': () => {
      state.status = 'voided'
      return [null, 204]
    },
  })
  return { ...opened, state }
}
