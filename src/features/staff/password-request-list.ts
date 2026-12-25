import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
type Row = Database['public']['Functions']['list_password_requests']['Returns'][number]

export type PasswordRequest = Omit<Row, 'full_name'> & { full_name: string | null }

export async function listPasswordRequests(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['password_request_sort'], 'statuses'>,
): Promise<PasswordRequest[]> {
  const { data, error } = await client.rpc('list_password_requests', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_statuses: chosen.statuses as Enums['password_request_status'][],
  })
  if (error) throw error
  return data
}

export async function approvePasswordRequest(
  client: AppClient,
  requestId: string,
  code: string,
) {
  const { data, error } = await client.rpc('approve_password_request', {
    request_id: requestId,
    code,
  })
  if (error) throw error
  return data
}

export async function rejectPasswordRequest(client: AppClient, requestId: string) {
  const { error } = await client.rpc('reject_password_request', {
    request_id: requestId,
  })
  if (error) throw error
}
