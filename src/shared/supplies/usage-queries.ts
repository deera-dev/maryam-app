import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/list-screen'

type UsageRow = Database['public']['Functions']['list_supply_usages']['Returns'][number]
type EmptyColumn = 'total_cost' | 'note' | 'created_by_name' | 'own_void_until'

const sourceRules = z.array(
  z.object({
    purchase_id: z.string(),
    document_number: z.string(),
    quantity: z.number(),
    total_price: z.number().nullable(),
  }),
)

export type SupplyUsage = Omit<UsageRow, EmptyColumn | 'sources'> & {
  [Column in EmptyColumn]: UsageRow[Column] | null
} & { sources: z.infer<typeof sourceRules> }

function readUsage(usage: UsageRow): SupplyUsage {
  return { ...usage, sources: sourceRules.parse(usage.sources) }
}

type UsageOwner = { only_product_model_id: string } | { only_supply_id: string }

export async function listSupplyUsages(
  client: AppClient,
  brandId: string,
  owner: UsageOwner,
  page: { after_id: string | undefined; page_size: number },
): Promise<SupplyUsage[]> {
  const { data, error } = await client.rpc('list_supply_usages', {
    ...owner,
    brand_id: brandId,
    page_size: page.page_size,
    ...(page.after_id ? { after_id: page.after_id } : {}),
  })
  if (error) throw error
  return data.map(readUsage)
}

export async function searchSupplyUsages(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Database['public']['Enums']['purchase_sort'], 'dates'>,
): Promise<SupplyUsage[]> {
  const [used_from, used_until] = chosen.dates
  const { data, error } = await client.rpc('list_supply_usages', {
    ...page,
    brand_id: brandId,
    ...(after_id ? { after_id } : {}),
    ...(used_from ? { used_from } : {}),
    ...(used_until ? { used_until } : {}),
  })
  if (error) throw error
  return data.map(readUsage)
}
