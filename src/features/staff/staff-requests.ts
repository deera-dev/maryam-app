import { callFunction } from '@/lib/call-function'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type WithNames<Row> = Omit<Row, 'full_name' | 'phone'> & { full_name: string | null }

export type StaffFilter = 'roles' | 'statuses' | 'stores'
export type StaffListRow = WithNames<Functions['list_staff']['Returns'][number]>
export type StaffDetail = WithNames<Functions['get_staff']['Returns'][number]> & {
  phone: string | null
}
export type StaffAccess = {
  roles: Enums['staff_role'][]
  location_ids: string[]
  permissions: Enums['staff_permission'][]
}

export async function listStaff(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['staff_sort'], StaffFilter>,
): Promise<StaffListRow[]> {
  const { data, error } = await client.rpc('list_staff', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_roles: chosen.roles as Enums['staff_role'][],
    only_statuses: chosen.statuses as Enums['staff_status'][],
    only_location_ids: chosen.stores,
  })
  if (error) throw error
  return data
}

export async function getStaff(
  client: AppClient,
  brandId: string,
  staffId: string,
): Promise<StaffDetail | null> {
  const { data, error } = await client
    .rpc('get_staff', { brand_id: brandId, staff_id: staffId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function loadStores(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('locations')
    .select('value:id, label:name')
    .eq('brand_id', brandId)
    .eq('kind', 'store')
    .is('archived_at', null)
    .order('name')
  if (error) throw error
  return data
}

export async function saveStaffAccess(
  client: AppClient,
  brandId: string,
  staff: StaffDetail,
  { permissions, ...access }: StaffAccess,
) {
  const { error } = await client.rpc(
    staff.status === 'pending' ? 'approve_staff' : 'set_staff_access',
    {
      brand_id: brandId,
      staff_id: staff.id,
      ...access,
      ...(staff.can_give_permissions ? { permissions } : {}),
    },
  )
  if (error) throw error
}

export type NewStaff = StaffAccess & { username: string; password: string }

export async function createStaff(
  client: AppClient,
  brandId: string,
  staff: NewStaff,
): Promise<string> {
  if (staff.roles.length === 0) {
    throw Object.assign(new Error('Staff need a role'), { code: 'SF001' })
  }
  const answer = await callFunction(client, 'create-staff', {
    ...staff,
    brand_id: brandId,
  })
  return answer.staff_id
}

export function setStaffPassword(client: AppClient, staffId: string, password: string) {
  return callFunction(client, 'set-staff-password', { staff_id: staffId, password })
}

export async function closeStaff(client: AppClient, staffId: string, reason: string) {
  const { error } = await client.rpc('close_staff', { staff_id: staffId, reason })
  if (error) throw error
}

export async function reopenStaff(client: AppClient, staffId: string) {
  const { error } = await client.rpc('reopen_staff', { staff_id: staffId })
  if (error) throw error
}
