import type { AppClient } from '@/lib/supabase'

export type Reason = { id: string; name: string; is_sewing_fault: boolean }

export async function listReasons(client: AppClient, brandId: string): Promise<Reason[]> {
  const { data, error } = await client
    .from('reject_reasons')
    .select('id, name, is_sewing_fault')
    .eq('brand_id', brandId)
    .is('archived_at', null)
    .order('name')
  if (error) throw error
  return data
}
