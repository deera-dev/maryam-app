import { useQuery } from '@tanstack/react-query'
import type { Database } from '@/lib/database.types'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { CashKind } from './cash-requests'

type Enums = Database['public']['Enums']
type CategoryRow =
  Database['public']['Functions']['list_cash_categories']['Returns'][number]
export type CashCategory = Omit<CategoryRow, 'archived_at'> & {
  archived_at: string | null
}
export type CategorySort = Enums['cash_category_sort']

const columns =
  'id, name, kind, is_business_expense, is_automatic, source_key, archived_at'

export async function listCategories(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<CategorySort, 'kinds' | 'expense' | 'statuses'>,
): Promise<CashCategory[]> {
  const { data, error } = await client.rpc('list_cash_categories', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_kinds: chosen.kinds as CashKind[],
    only_business_expenses: chosen.expense.length > 0,
    only_statuses: chosen.statuses as Enums['master_status'][],
  })
  if (error) throw error
  return data
}

export async function getCategory(client: AppClient, categoryId: string) {
  const { data, error } = await client
    .from('cash_categories')
    .select(columns)
    .eq('id', categoryId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function saveCategory(
  client: AppClient,
  ids: { brand_id: string; cash_category_id: string },
  values: { name: string; kind: CashKind; is_business_expense: boolean },
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_cash_category', {
    ...ids,
    ...values,
    ...draft,
  })
  if (error) throw error
}

export async function archiveCategory(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_cash_category_archived', {
    cash_category_id: id,
    archived,
  })
  if (error) throw error
}

export function useCategories() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['cash', 'categories', 'choices', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from('cash_categories')
        .select(columns)
        .eq('brand_id', brand.id)
        .order('name')
      if (error) throw error
      return data
    },
  })
}
