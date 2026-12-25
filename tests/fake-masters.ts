import { screen, within } from '@testing-library/react'
import type { StaffBrand } from '@/shared/current-staff'
import { fakeDrafts } from './fake-drafts'
import { fakeSupabase, sampleBrand } from './fake-supabase'

type Row = Record<string, unknown> & {
  id: string
  name: string
  archived_at: string | null
}

const tables = {
  locations: 'location',
  sizes: 'size',
  suppliers: 'supplier',
  cash_accounts: 'cash_account',
  fabrics: 'fabric',
  supplies: 'supply',
  cutters: 'cutter',
  workers: 'worker',
  sewing_workshops: 'sewing_workshop',
  reject_reasons: 'reject_reason',
}
type Body = Record<string, never> & {
  search: string
  only_statuses: string[]
  size_ids: string[]
  archived: boolean
}

export function fakeMasters(
  table: keyof typeof tables,
  rows: Row[],
  brand: Partial<StaffBrand> = { roles: ['admin'] },
) {
  const drafts = fakeDrafts()
  const others: Record<string, unknown>[] = []
  let refusal: [unknown, number] | null = null
  const one = tables[table]

  const server = fakeSupabase({
    brands: [sampleBrand(brand)],
    answers: {
      ...drafts.answers,
      'POST /rest/v1/rpc/list_drafts': () => [others],
      'POST /rest/v1/rpc/list_record_history': () => [
        [
          {
            id: 1,
            source_table: table,
            action: 'update',
            before_data: { name: 'Nama lama' },
            after_data: { name: 'Nama baru' },
            hidden_columns: [],
            names: {},
            staff_name: 'Rina',
            occurred_at: '2026-12-25T07:20:00Z',
            reason: null,
            permission_granted_by: null,
          },
        ],
      ],
      [`GET /rest/v1/${table}`]: () => [rows],
      [`POST /rest/v1/rpc/list_${table}`]: ({ search, only_statuses }: Body) => [
        rows.filter(
          ({ name, archived_at }) =>
            name.toLowerCase().includes(search) &&
            (only_statuses.length === 0
              ? !archived_at
              : only_statuses.includes(archived_at ? 'archived' : 'in_use')),
        ),
      ],
      [`POST /rest/v1/rpc/save_${one}`]: () => refusal ?? [null, 204],
      [`POST /rest/v1/rpc/set_${one}_archived`]: ({ archived }: Body) => {
        for (const row of rows) row.archived_at = archived ? '2026-12-25T07:20:00Z' : null
        return refusal ?? [null, 204]
      },
      'POST /rest/v1/rpc/order_sizes': ({ size_ids }: Body) => {
        if (refusal) return refusal
        rows.sort((a, b) => size_ids.indexOf(a.id) - size_ids.indexOf(b.id))
        return [null, 204]
      },
    },
  })
  server.keepSignedIn()
  return {
    ...server,
    drafts,
    others,
    refuseWith: (answer: [unknown, number] | null) => {
      refusal = answer
    },
    lastBody: (name: string) => server.sent(`/rest/v1/rpc/${name}`).at(-1)?.body,
  }
}

export async function namesShown(list: string) {
  const items = await screen.findByRole('list', { name: list })
  return within(items)
    .getAllByRole('listitem')
    .map((item) => item.textContent)
}
