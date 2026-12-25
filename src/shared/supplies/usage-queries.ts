import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type UsageRow = Database['public']['Functions']['list_supply_usages']['Returns'][number]
type EmptyColumn = 'note' | 'created_by_name' | 'own_void_until'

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
  return data.map((usage) => ({ ...usage, sources: sourceRules.parse(usage.sources) }))
}
