import type { Json } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { PartOutput } from './part-rules'

export async function saveParts(
  client: AppClient,
  brandId: string,
  staffId: string,
  { starts_month, components }: PartOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_salary_components', {
    brand_id: brandId,
    staff_id: staffId,
    starts_month,
    components: components as Json,
    ...draft,
  })
  if (error) throw error
}
