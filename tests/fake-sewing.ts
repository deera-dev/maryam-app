import type { StaffRole } from '@/shared/current-staff'
import { modelsToCard } from './fake-cards-to-make'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

export const modelToSew = () => ({
  id: 'one',
  code: 'W-001-WLF',
  cut_on: '2026-12-01',
  wage_level: null as string | null,
  own_wage: null as number | null,
  pieces: 40,
  at_sewers: 12,
  handed_in: 9,
  sizes: [
    {
      id: 'midi',
      name: 'Midi',
      quantity: 33,
      remaining: 19,
      colors: [
        { id: 'black', name: '1 · Hitam', quantity: 20, remaining: 10 },
        { id: 'white', name: '2 · Putih', quantity: 13, remaining: 9 },
      ],
    },
    { id: 'jumbo', name: 'Jumbo', quantity: 7, remaining: 0, colors: [] },
  ],
})
const colors = [
  { id: 'black', name: '1 · Hitam', quantity: 7 },
  { id: 'white', name: '2 · Putih', quantity: 5 },
]
const row = {
  id: 'first',
  number: 'KJ-2612-0001',
  model_code: 'W-001-WLF',
  size_name: 'Midi',
  quantity: 12,
  colors,
  taken_on: '2026-12-20',
  maker_code: null,
  maker_name: null,
  status: 'at_sewer',
  handed_in_on: null,
  days_out: 5,
}
const card = () => ({
  ...row,
  product_model_id: 'one',
  period_label: '26',
  cutter_name: 'Wawan',
  wage_level: 'medium',
  wage_rate: 2000,
  worker_id: null as string | null,
  sewing_workshop_id: null as string | null,
  maker_code: null as string | null,
  maker_name: null as string | null,
  handed_in_at: null,
  handed_in_by_name: null,
  incomplete_note: null,
  completed_on: null,
  print_count: 0,
  created_at: '2026-12-20T03:00:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
})

export function openSewing(
  path: string,
  role: StaffRole = 'sewing',
  opened = modelToSew(),
) {
  const sari = { id: 'sari', code: '29', name: 'Sari', archived_at: null }
  const workshop = { id: 'cmt', code: 'CMT 1', name: 'Jahit Contoh', archived_at: null }
  const server = fakeMasters('workers', [sari], { roles: [role] })
  const shown = card()
  const checked = { rounds: [] as unknown[] }
  Object.assign(server.state.answers, {
    'GET /rest/v1/sewing_workshops': () => [[workshop]],
    'POST /rest/v1/rpc/list_sewing_workshops': () => [[workshop]],
    'POST /rest/v1/rpc/list_models_to_sew': () => [[{ ...opened, uncarded: 19 }]],
    'POST /rest/v1/rpc/get_model_to_sew': () => [[opened]],
    'POST /rest/v1/rpc/issue_sewing_cards': () => [
      [{ id: 'first', number: 'KJ-2612-0001' }],
    ],
    'POST /rest/v1/rpc/list_models_to_card': () => [modelsToCard()],
    'POST /rest/v1/rpc/issue_cards_for_models': () => ['batch-1'],
    'POST /rest/v1/rpc/save_model_wage': () => [null, 204],
    'POST /rest/v1/rpc/list_sewing_cards': () => [[row]],
    'POST /rest/v1/rpc/get_sewing_card': () => [[shown]],
    'POST /rest/v1/rpc/list_sewing_cards_to_print': () => [[shown]],
    'POST /rest/v1/rpc/record_sewing_card_prints': () => [null, 204],
    'POST /rest/v1/rpc/set_sewing_card_maker': () => {
      Object.assign(shown, { maker_code: 'CMT 1', maker_name: 'Jahit Contoh' })
      return [null, 204]
    },
    'POST /rest/v1/rpc/get_card_inspection': () => [
      [
        {
          items: [
            { id: 'line-1', name: '1 · Hitam', quantity: 7, passed: 0, remaining: 7 },
            { id: 'line-2', name: '2 · Putih', quantity: 5, passed: 0, remaining: 5 },
          ],
          ...checked,
        },
      ],
    ],
    'GET /rest/v1/reject_reasons': () => [
      [{ id: 'crooked', name: 'Jahitan miring', is_sewing_fault: true }],
    ],
    'POST /rest/v1/rpc/get_production_receipt': () => [
      [
        {
          code: 'W-001-WLF',
          cut_on: '2026-12-01',
          cutter_name: 'Wawan',
          fabric_names: 'Wolfis',
          sizes: [
            {
              name: 'Midi',
              rows: Array.from({ length: 16 }, (_, index) => ({
                number: `KJ-2612-${String(index + 1).padStart(4, '0')}`,
                maker_name: 'Sari',
                maker_code: '29',
                quantity: 12,
                taken_on: '2026-12-20',
                handed_in_on: index === 0 ? '2026-12-22' : null,
                is_inspected: index === 0,
                passed: index === 0 ? 11 : 0,
                rejected: index === 0 ? 1 : 0,
                note: null,
              })),
            },
          ],
        },
      ],
    ],
    'POST /rest/v1/rpc/list_cards_to_inspect': () => [[]],
    'POST /rest/v1/rpc/record_inspection': () => {
      checked.rounds = [
        {
          id: 'round-1',
          round: 1,
          inspected_on: '2026-12-25',
          note: null,
          created_by_name: 'Rina',
          lines: [
            { outcome: 'passed', reason: null, quantity: 10 },
            { outcome: 'rejected', reason: 'Jahitan miring', quantity: 2 },
          ],
          deduction: { amount: 4000, decision: 'pending' },
        },
      ]
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_inspection': () => {
      checked.rounds = []
      return [null, 204]
    },
    'GET /rest/v1/sewing_cards': (_: unknown, query: URLSearchParams) => [
      query.get('number') === 'like.%-2612-0001' ? { id: 'first' } : null,
    ],
    'POST /rest/v1/rpc/hand_in_sewing_card': (sent: {
      is_incomplete: boolean
      incomplete_note: string
    }) => {
      Object.assign(shown, {
        status: sent.is_incomplete ? 'incomplete' : 'handed_in',
        handed_in_on: '2026-12-25',
        maker_code: '29',
        maker_name: 'Sari',
        incomplete_note: sent.incomplete_note,
      })
      return [null, 204]
    },
    'POST /rest/v1/rpc/complete_sewing_card': () => {
      Object.assign(shown, { status: 'handed_in', completed_on: '2026-12-25' })
      return [null, 204]
    },
    'POST /rest/v1/rpc/undo_sewing_card_hand_in': () => {
      Object.assign(shown, { status: 'at_sewer', handed_in_on: null })
      return [null, 204]
    },
    'POST /rest/v1/rpc/correct_sewing_card': () => [null, 204],
    'POST /rest/v1/rpc/void_sewing_card': ({ reason }: { reason: string }) => {
      Object.assign(shown, {
        status: 'voided',
        voided_at: '2026-12-25T07:20:00Z',
        voided_by_name: 'Rina',
        void_reason: reason,
      })
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
