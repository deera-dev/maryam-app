import type { StaffRole } from '@/shared/current-staff'
import { openStock } from './fake-stock'

const item = (
  id: string,
  color_name: string,
  size_name: string,
  recorded: number,
  counted: number,
) => ({
  id,
  color_name,
  size_id: size_name.toLowerCase(),
  size_name,
  recorded,
  counted,
  reason: null as string | null,
  reason_note: null as string | null,
})

export function openCounts(path: string, role: StaffRole = 'admin') {
  const opened = openStock(path, role)
  const isAdmin = role === 'admin'
  let status: 'open' | 'finished' | 'voided' = 'open'
  let models = [
    {
      id: 'first',
      code: 'W-002-WLF',
      period_label: null,
      counted: 7,
      difference: 3,
      items: [
        item('black-midi', '1 · Hitam', 'Midi', 5, 4),
        item('black-jumbo', '1 · Hitam', 'Jumbo', 2, 0),
        item('white-midi', '2 · Putih', 'Midi', 3, 3),
      ],
    },
  ]
  const count = () => ({
    id: 'count',
    document_number: 'SO-2612-0001',
    location_id: 'warehouse',
    location_name: 'Gudang barang jadi',
    status,
    note: 'Akhir bulan',
    created_at: '2026-12-25T07:20:00Z',
    created_by_name: 'Rina',
    finished_at: status === 'finished' ? '2026-12-25T08:00:00Z' : null,
    finished_by_name: status === 'finished' ? 'Sari' : null,
    voided_at: status === 'voided' ? '2026-12-25T08:10:00Z' : null,
    voided_by_name: status === 'voided' ? 'Sari' : null,
    void_reason: status === 'voided' ? 'Dihitung dua kali' : null,
    can_count: status === 'open' && role !== 'finance',
    can_finish: status === 'open' && isAdmin,
    can_void: status !== 'voided' && isAdmin,
    own_void_until: null,
    models,
  })
  Object.assign(opened.server.state.answers, {
    'GET /rest/v1/staff_locations': () => [[{ location_id: 'store' }]],
    'POST /rest/v1/rpc/list_stock_counts': () => [
      [
        { ...count(), model_count: 1, difference: 3 },
        {
          ...count(),
          id: 'before',
          document_number: 'SO-2611-0004',
          location_name: 'Toko 1',
          status: 'finished',
          model_count: 12,
          difference: 5,
        },
      ],
    ],
    'POST /rest/v1/rpc/get_stock_count': () => [[count()]],
    'POST /rest/v1/rpc/start_stock_count': () => [null, 204],
    'POST /rest/v1/rpc/save_counted_model': () => [null, 204],
    'POST /rest/v1/rpc/remove_counted_model': () => {
      models = []
      return [null, 204]
    },
    'POST /rest/v1/rpc/finish_stock_count': () => {
      status = 'finished'
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_stock_count': () => {
      status = 'voided'
      return [null, 204]
    },
  })
  return opened
}
