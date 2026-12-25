import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

export type MovedCards =
  Database['public']['Functions']['list_moved_cards']['Returns'][number]

export async function moveCards(
  client: AppClient,
  values: { brand_id: string; sewing_card_ids: string[]; pays_on: string },
) {
  const { error } = await client.rpc('move_cards_to_payday', values)
  if (error) throw error
}

export async function listMovedCards(
  client: AppClient,
  brandId: string,
): Promise<MovedCards[]> {
  const { data, error } = await client.rpc('list_moved_cards', { brand_id: brandId })
  if (error) throw error
  return data
}
