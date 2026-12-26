import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']
type Opened = Functions['get_cash_closing']['Returns'][number]
type EmptyText =
  | 'note'
  | 'created_by_name'
  | 'checked_at'
  | 'checked_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'
type Listed = Functions['list_cash_closings']['Returns'][number]

export type DrawerPreview = Omit<
  Functions['preview_cash_closing']['Returns'][number],
  'last_closed_at'
> & { last_closed_at: string | null }
export type CashClosing = Omit<Opened, EmptyText> & {
  [Column in EmptyText]: string | null
}
export type ClosingRow = Omit<Listed, 'note' | 'created_by_name'> & {
  note: string | null
  created_by_name: string | null
}
export type ClosingFilter = 'dates' | 'stores' | 'staff' | 'statuses'

export async function previewClosing(
  client: AppClient,
  brandId: string,
  locationId: string,
): Promise<DrawerPreview> {
  const { data, error } = await client
    .rpc('preview_cash_closing', { brand_id: brandId, location_id: locationId })
    .single()
  if (error) throw error
  return data
}

export async function closeDrawer(
  client: AppClient,
  closing: Omit<Functions['close_drawer']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('close_drawer', { ...closing, ...draft })
  if (error) throw error
}

export async function listClosings(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['cash_closing_sort'], ClosingFilter>,
): Promise<ClosingRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_cash_closings', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { closed_from: from } : {}),
    ...(until ? { closed_until: until } : {}),
    brand_id: brandId,
    only_location_ids: chosen.stores,
    only_staff_ids: chosen.staff,
    only_statuses: chosen.statuses as Enums['cash_closing_status'][],
  })
  if (error) throw error
  return data
}

export async function getClosing(
  client: AppClient,
  closingId: string,
): Promise<CashClosing | null> {
  const { data, error } = await client
    .rpc('get_cash_closing', { cash_closing_id: closingId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function checkClosing(client: AppClient, closingId: string) {
  const { error } = await client.rpc('check_cash_closing', { cash_closing_id: closingId })
  if (error) throw error
}

export async function voidClosing(client: AppClient, closingId: string, reason: string) {
  const { error } = await client.rpc('void_cash_closing', {
    cash_closing_id: closingId,
    reason,
  })
  if (error) throw error
}
