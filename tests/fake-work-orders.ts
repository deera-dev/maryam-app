import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeCuttingAnswers, fakeFabric } from './fake-cutting'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const sizes = [
  { id: 'midi', name: 'Midi' },
  { id: 'jumbo', name: 'Jumbo' },
]

const listed = {
  id: 'first',
  code: 'W-004-WOL',
  status: 'uncut',
  ordered_on: '2026-12-24',
  cutter_name: 'Wawan',
  main_fabric_name: 'Wolfis',
  pattern_code: 'POLA-7',
  photo_path: null,
  is_changed: true,
  sizes: sizes.slice(0, 1),
}

const opened = {
  ...listed,
  brand_id: 'sample',
  cutter_id: 'wawan',
  main_fabric_id: 'wolfis',
  own_short_code: null,
  combinations: [{ id: 'puring', name: 'Puring' }],
  change_note: 'Lengan 2 cm lebih pendek' as string | null,
  note: 'Kancing dari gudang' as string | null,
  photo_path: null as string | null,
  product_model_id: null as string | null,
  created_at: '2026-12-24T02:00:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
}

type Opening = { role?: StaffRole; order?: Partial<typeof opened> | null }

export function openWorkOrders(
  path: string,
  { role = 'cutting', order = {} }: Opening = {},
) {
  const fabrics = [fakeFabric('wolfis', 'Wolfis'), fakeFabric('puring', 'Puring')]
  const server = fakeMasters('fabrics', fabrics, { roles: [role] })
  const state = order && { ...opened, ...order }
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    ...fakeCuttingAnswers(fabrics),
    'POST /rest/v1/rpc/list_work_orders': () => [
      [
        listed,
        { ...listed, id: 'second', code: 'W-003-PUR', status: 'cut', is_changed: false },
      ],
    ],
    'POST /rest/v1/rpc/get_work_order': () => [state ? [state] : []],
    'POST /rest/v1/rpc/preview_work_order_code': ({ short_code = 'WOL' }) => [
      `W-005-${short_code.toUpperCase()}`,
    ],
    'POST /rest/v1/rpc/list_pattern_codes': () => [['POLA-7', 'POLA-8']],
    'POST /rest/v1/rpc/save_work_order': () => ['W-005-WOL'],
    'POST /rest/v1/rpc/void_work_order': ({ reason }: { reason: string }) => {
      Object.assign(state ?? {}, {
        status: 'voided',
        voided_at: '2026-12-25T02:00:00Z',
        voided_by_name: 'Rina',
        void_reason: reason,
      })
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
