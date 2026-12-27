import type { StaffRole } from '@/shared/current-staff'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

const cuts = [
  { code: 'W-003-WLF', pieces: 100 },
  { code: 'W-004-WLF', pieces: 80 },
]

export function openCuttingWages(path: string, role: StaffRole = 'admin') {
  const server = fakeMasters('cutters', [], { roles: [role] })
  const state = {
    days: [
      {
        effective_from: '2026-12-30',
        status: 'upcoming',
        rates: [{ spreads: 2, amount: 4500 }],
      },
      {
        effective_from: '2026-12-01',
        status: 'current',
        rates: [
          { spreads: 2, amount: 4000 },
          { spreads: 3, amount: 5000 },
        ],
      },
    ],
  }
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/list_cutting_rates': () => [state.days],
    'POST /rest/v1/rpc/save_cutting_rates': () => [null, 204],
    'POST /rest/v1/rpc/correct_cutting_rates': () => [null, 204],
    'POST /rest/v1/rpc/cancel_cutting_rates': () => {
      state.days = state.days.slice(1)
      return [null, 204]
    },
    'POST /rest/v1/rpc/list_cuts_without_spreads': () => [
      cuts.map((cut) => ({
        ...cut,
        id: cut.code,
        cutter_name: 'Wawan',
        cut_on: '2026-12-20',
      })),
    ],
    'POST /rest/v1/rpc/set_cutting_spreads': () => [null, 204],
  })
  return { server, user: openApp(path) }
}
