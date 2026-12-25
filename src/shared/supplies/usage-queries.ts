import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { messages } from '@/shared/messages'

type UsageRow = Database['public']['Functions']['list_supply_usages']['Returns'][number]
type EmptyColumn = 'total_cost' | 'note' | 'created_by_name' | 'own_void_until'

export const usageFilters = [
  {
    id: 'dates' as const,
    label: messages.supplyUsage.date,
    options: [],
    isDates: true,
  },
]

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

type UsageOwner = { only_product_model_id?: string; only_supply_id?: string }

export async function listSupplyUsages(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Database['public']['Enums']['purchase_sort'], 'dates'>,
  owner: UsageOwner = {},
): Promise<SupplyUsage[]> {
  const [used_from, used_until] = chosen.dates
  const { data, error } = await client.rpc('list_supply_usages', {
    ...page,
    ...owner,
    brand_id: brandId,
    ...(after_id ? { after_id } : {}),
    ...(used_from ? { used_from } : {}),
    ...(used_until ? { used_until } : {}),
  })
  if (error) throw error
  return data.map(readUsage)
}
