import type { StaffDetail, StaffListRow } from '@/features/staff/staff-requests'
import { fakeSupabase, sampleBrand } from './fake-supabase'

export const storeId = '30000000-0000-4000-8000-000000000001'

export function sampleStaff(changes: Partial<StaffDetail> = {}): StaffDetail {
  return {
    id: '40000000-0000-4000-8000-000000000001',
    username: 'budi',
    full_name: null,
    phone: null,
    status: 'active',
    created_at: '2026-12-24T20:00:00Z',
    is_owner: false,
    is_developer: false,
    roles: ['cashier'],
    location_ids: [],
    permissions: [],
    can_change_status: true,
    can_change_access: true,
    can_give_permissions: false,
    can_set_password: false,
    ...changes,
  }
}

type ListRequest = {
  search: string
  sort: string
  only_roles: string[]
  only_statuses: string[]
  after_id?: string
  page_size: number
}

export function fakeStaffScreen(
  people: StaffDetail[],
  history: unknown[] = [],
  isOwner = false,
) {
  const refusals: Record<string, string> = {}
  const stores = [{ value: storeId, label: 'Toko 1' }]

  function change(changes: (body: Record<string, never>) => Partial<StaffDetail>) {
    return (body: Record<string, never>): [unknown, number?] => {
      const person = people.find(({ id }) => id === body.staff_id)
      const refusal = refusals.code
      if (refusal) return [{ code: refusal, message: 'refused' }, 400]
      if (person) Object.assign(person, changes(body))
      return [null, 204]
    }
  }

  function answerFunction(status: number, answer: unknown): () => [unknown, number] {
    return () => (refusals.code ? [{ error: refusals.code }, 400] : [answer, status])
  }

  const server = fakeSupabase({
    brands: [sampleBrand({ roles: ['admin'], is_owner: isOwner })],
    answers: {
      'GET /rest/v1/locations': () => [stores],
      'POST /rest/v1/rpc/list_staff': (body: ListRequest): [StaffListRow[]] => {
        const found = people.filter(
          (person) =>
            person.username.includes(body.search.toLowerCase()) &&
            (body.only_roles.length === 0 ||
              person.roles.some((role) => body.only_roles.includes(role))) &&
            (body.only_statuses.length === 0
              ? person.status !== 'closed'
              : body.only_statuses.includes(person.status)),
        )
        const start = found.findIndex(({ id }) => id === body.after_id) + 1
        return [found.slice(start, start + body.page_size)]
      },
      'POST /rest/v1/rpc/get_staff': (body: { staff_id: string }) => [
        people.filter(({ id }) => id === body.staff_id),
      ],
      'POST /rest/v1/rpc/approve_staff': change(({ roles = [] }) => ({
        roles,
        status: 'active',
      })),
      'POST /rest/v1/rpc/set_staff_access': change(
        ({ roles = [], location_ids = [] }) => ({
          roles,
          location_ids,
        }),
      ),
      'POST /rest/v1/rpc/close_staff': change(() => ({ status: 'closed' })),
      'POST /rest/v1/rpc/reopen_staff': change(() => ({ status: 'active' })),
      'POST /functions/v1/create-staff': answerFunction(201, { staff_id: people[0]?.id }),
      'POST /functions/v1/set-staff-password': answerFunction(200, {}),
      'POST /rest/v1/rpc/list_record_history': () => [history],
    },
  })
  server.keepSignedIn()
  const lastBody = (rpc: string) => server.sent(`/rest/v1/rpc/${rpc}`).at(-1)?.body
  return { ...server, refusals, lastBody }
}
