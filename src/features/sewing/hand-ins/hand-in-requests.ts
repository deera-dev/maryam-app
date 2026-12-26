import type { Database, Json } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { Maker } from '../card-requests'
import type { InspectedLine } from '../inspections/inspection-requests'

type Functions = Database['public']['Functions']
type Row = Functions['find_cards_to_hand_in']['Returns'][number]

export type FoundCard = Omit<Row, 'maker_code' | 'maker_name'> & {
  maker_code: string | null
  maker_name: string | null
}
export type CardHandIn = {
  sewing_card_id: string
  is_incomplete: boolean
  incomplete_note: string
  faults: InspectedLine[] | null
}

export async function findCards(
  client: AppClient,
  brandId: string,
  numberEnd: string,
): Promise<FoundCard[]> {
  const { data, error } = await client.rpc('find_cards_to_hand_in', {
    brand_id: brandId,
    number_end: numberEnd,
  })
  if (error) throw error
  return data
}

type HandIns = { brandId: string; day: string; maker: Maker; cards: CardHandIn[] }

export async function recordHandIns(
  client: AppClient,
  { brandId, day, maker, cards }: HandIns,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_hand_ins', {
    brand_id: brandId,
    handed_in_on: day,
    cards: cards as unknown as Json,
    ...(maker.worker_id ? { worker_id: maker.worker_id } : {}),
    ...(maker.sewing_workshop_id ? { sewing_workshop_id: maker.sewing_workshop_id } : {}),
    ...draft,
  })
  if (error) throw error
}
