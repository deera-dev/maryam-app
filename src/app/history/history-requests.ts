import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ChangeEntry } from '@/shared/history/describe-history'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Schema = Database['public']
type Row = Schema['Functions']['list_history']['Returns'][number]
type MissingKeys =
  'staff_name' | 'reason' | 'device' | 'permission_granted_by' | 'permission_granted_at'
export type HistorySort = Schema['Enums']['history_sort']
export type HistoryPart = Schema['Enums']['history_part']
export type HistoryFilter = 'staff' | 'actions' | 'parts' | 'givers' | 'dates'

export type SavedEntry = Omit<ChangeEntry, 'names'> & {
  id: number
  entry_order: number
  record_id: string
  parent_id: string | null
  salary_staff_id: string | null
  document_number: string | null
  form_name: string | null
  first_data: Record<string, unknown> | null
}
type Names = Record<string, string>
export type Save = Omit<Row, MissingKeys | 'entries' | 'names'> & {
  [Key in MissingKeys]: Row[Key] | null
} & { entries: SavedEntry[]; names: Names }

export const appItself = '00000000-0000-0000-0000-000000000000'
export const entriesPerPage = 50

export async function listHistory(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<HistorySort, HistoryFilter>,
): Promise<Save[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_history', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { changed_from: from } : {}),
    ...(until ? { changed_until: until } : {}),
    brand_id: brandId,
    only_staff: chosen.staff,
    only_actions: chosen.actions as Schema['Enums']['audit_action'][],
    only_parts: chosen.parts as HistoryPart[],
    only_givers: chosen.givers,
  })
  if (error) throw error
  return data as unknown as Save[]
}

export async function listSavedEntries(
  client: AppClient,
  brandId: string,
  saveId: string,
  afterOrder: number,
): Promise<Pick<Save, 'entries' | 'names'>> {
  const { data, error } = await client
    .rpc('list_history_entries', {
      brand_id: brandId,
      save_id: saveId,
      after_order: afterOrder,
      page_size: entriesPerPage,
    })
    .single()
  if (error) throw error
  return data as unknown as Pick<Save, 'entries' | 'names'>
}

export async function listHistoryPeople(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_history_people', { brand_id: brandId })
  if (error) throw error
  return data
}
