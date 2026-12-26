import type { StaffBrand } from '@/shared/current-staff'
import { fakeSupabase, openApp, sampleBrand } from './fake-supabase'

type Body = Record<string, unknown>
type Row = { id: string; amounts: Record<string, number | null> } & Body

export const placeId = '30000000-0000-4000-8000-000000000001'
export const modelId = '30000000-0000-4000-8000-000000000002'

export function reportRow(id: string, amounts: Row['amounts'], changes: Body = {}): Row {
  return {
    id,
    name: null,
    detail: null,
    day: null,
    tag: null,
    record_kind: null,
    record_id: null,
    amounts,
    ...changes,
  }
}

function sumOf(rows: Row[]) {
  const totals: Record<string, number> = {}
  for (const { amounts } of rows) {
    for (const [key, amount] of Object.entries(amounts)) {
      if (amount !== null) totals[key] = (totals[key] ?? 0) + amount
    }
  }
  return totals
}

export function openReport(
  path: string,
  rowsPerCounting: Record<string, Row[]>,
  staff: Partial<StaffBrand> = { is_owner: true, roles: [] },
) {
  const server = fakeSupabase({ brands: [sampleBrand(staff)] })
  Object.assign(server.state.answers, {
    'GET /rest/v1/locations': () => [
      [{ id: placeId, name: 'Toko contoh', kind: 'store', archived_at: null }],
    ],
    'POST /rest/v1/rpc/get_report': (body: Body) => {
      const rows = rowsPerCounting[String(body.counted_by)] ?? []
      const totals = sumOf(rows)
      return [body.after_id ? [] : rows.map((row) => ({ ...row, totals }))]
    },
  })
  server.keepSignedIn()
  const user = openApp(path)
  const asked = () => server.sent('/rest/v1/rpc/get_report').at(-1)?.body as Body
  return { server, user, asked }
}
