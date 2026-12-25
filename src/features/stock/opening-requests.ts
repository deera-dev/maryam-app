import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { QuantitySort } from '@/shared/stock/movement-queries'
import { lineRules, type StockLine } from '@/shared/stock/stock-lines'
import type { OpeningOutput } from './opening-rules'

type Functions = Database['public']['Functions']
type Listed = Functions['list_opening_stock']['Returns'][number]
type Opened = Functions['get_opening_stock']['Returns'][number]
type EmptyColumn =
  | 'note'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'

export type OpeningRow = Omit<Listed, 'period_label' | 'created_by_name'> & {
  period_label: string | null
  created_by_name: string | null
}
export type Opening = Omit<Opened, EmptyColumn | 'lines'> & {
  [Column in EmptyColumn]: string | null
} & { lines: StockLine[] }

export async function listOpenings(
  client: AppClient,
  brandId: string,
  page: ListPage<QuantitySort, 'dates' | 'locations' | 'statuses'>,
): Promise<OpeningRow[]> {
  const { search, sort, chosen, after_id, page_size } = page
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_opening_stock', {
    brand_id: brandId,
    search,
    sort,
    page_size,
    only_location_ids: chosen.locations,
    only_statuses: chosen.statuses as Database['public']['Enums']['transaction_status'][],
    ...(from ? { recorded_from: from } : {}),
    ...(until ? { recorded_until: until } : {}),
    ...(after_id ? { after_id } : {}),
  })
  if (error) throw error
  return data
}

export async function getOpening(
  client: AppClient,
  openingId: string,
): Promise<Opening | null> {
  const { data, error } = await client
    .rpc('get_opening_stock', { stock_opening_id: openingId })
    .maybeSingle()
  if (error) throw error
  return data && { ...data, lines: lineRules.parse(data.lines) }
}

export async function recordOpening(
  client: AppClient,
  ids: { brand_id: string; stock_opening_id: string },
  values: OpeningOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_opening_stock', {
    ...ids,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function voidOpening(client: AppClient, openingId: string, reason: string) {
  const { error } = await client.rpc('void_opening_stock', {
    stock_opening_id: openingId,
    reason,
  })
  if (error) throw error
}
