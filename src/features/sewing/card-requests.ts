import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { WageLevel } from './model-requests'

type Enums = Database['public']['Enums']
type Returned<Name extends keyof Database['public']['Functions']> =
  Database['public']['Functions'][Name]['Returns'] extends (infer Row)[] ? Row : never
type OrNull<Row, Name extends keyof Row> = Omit<Row, Name> & {
  [Key in Name]: Row[Key] | null
}

export type CardStatus = Enums['sewing_card_status']
export type CardColor = { id: string; name: string; quantity: number }
export type CardRow = OrNull<
  Returned<'list_sewing_cards'>,
  'maker_code' | 'maker_name' | 'handed_in_on' | 'days_out'
>
export type SewingCard = Omit<
  OrNull<
    Returned<'get_sewing_card'>,
    | 'worker_id'
    | 'sewing_workshop_id'
    | 'maker_code'
    | 'maker_name'
    | 'handed_in_on'
    | 'handed_in_at'
    | 'handed_in_by_name'
    | 'incomplete_note'
    | 'completed_on'
    | 'created_by_name'
    | 'voided_at'
    | 'voided_by_name'
    | 'void_reason'
  >,
  'colors'
> & { colors: CardColor[] }
export type PrintedCard = Omit<
  OrNull<Returned<'list_sewing_cards_to_print'>, 'maker_code' | 'maker_name'>,
  'colors' | 'wage_level'
> & { colors: CardColor[]; wage_level: WageLevel | null }
export type Maker = { worker_id: string | null; sewing_workshop_id: string | null }

export async function listCards(
  client: AppClient,
  brandId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['sewing_card_sort'], 'dates' | 'statuses' | 'workers' | 'workshops'>,
  narrowed: { only_product_model_id?: string; handed_in_from?: string } = {},
): Promise<CardRow[]> {
  const [taken_from, taken_until] = chosen.dates
  const { data, error } = await client.rpc('list_sewing_cards', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(taken_from ? { taken_from } : {}),
    ...(taken_until ? { taken_until } : {}),
    ...narrowed,
    brand_id: brandId,
    only_statuses: chosen.statuses as CardStatus[],
    only_worker_ids: chosen.workers,
    only_workshop_ids: chosen.workshops,
  })
  if (error) throw error
  return data
}

export async function getCard(client: AppClient, cardId: string) {
  const { data, error } = await client.rpc('get_sewing_card', { sewing_card_id: cardId })
  if (error) throw error
  return (data[0] ?? null) as unknown as SewingCard | null
}

export type PrintChoice = { model?: string; card?: string; new?: boolean }

export async function listCardsToPrint(client: AppClient, choice: PrintChoice) {
  const { data, error } = await client.rpc('list_sewing_cards_to_print', {
    ...(choice.model ? { only_product_model_id: choice.model } : {}),
    ...(choice.card ? { only_sewing_card_id: choice.card } : {}),
    only_unprinted: choice.new ?? false,
  })
  if (error) throw error
  return data as unknown as PrintedCard[]
}

export async function recordPrints(client: AppClient, cardIds: string[]) {
  const { error } = await client.rpc('record_sewing_card_prints', {
    sewing_card_ids: cardIds,
  })
  if (error) throw error
}

export async function findCard(client: AppClient, brandId: string, place: string) {
  const { data, error } = await client
    .from('sewing_cards')
    .select('id')
    .eq('brand_id', brandId)
    .like('number', `%-${place}`)
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data ? getCard(client, data.id) : null
}

export async function handIn(
  client: AppClient,
  cardId: string,
  maker: Maker,
  values: { handed_in_on: string; is_incomplete: boolean; incomplete_note: string },
) {
  const { error } = await client.rpc('hand_in_sewing_card', {
    sewing_card_id: cardId,
    worker_id: maker.worker_id as string,
    sewing_workshop_id: maker.sewing_workshop_id as string,
    ...values,
  })
  if (error) throw error
}

export async function completeCard(client: AppClient, cardId: string) {
  const { error } = await client.rpc('complete_sewing_card', { sewing_card_id: cardId })
  if (error) throw error
}

export async function undoHandIn(client: AppClient, cardId: string, reason: string) {
  const { error } = await client.rpc('undo_sewing_card_hand_in', {
    sewing_card_id: cardId,
    reason,
  })
  if (error) throw error
}

export async function setMaker(client: AppClient, cardId: string, maker: Maker) {
  const { error } = await client.rpc('set_sewing_card_maker', {
    sewing_card_id: cardId,
    worker_id: maker.worker_id as string,
    sewing_workshop_id: maker.sewing_workshop_id as string,
  })
  if (error) throw error
}

export async function correctCount(
  client: AppClient,
  cardId: string,
  counted: { colors: { id: string; quantity: number }[]; reason: string },
) {
  const { error } = await client.rpc('correct_sewing_card', {
    sewing_card_id: cardId,
    ...counted,
  })
  if (error) throw error
}

export async function voidCard(client: AppClient, cardId: string, reason: string) {
  const { error } = await client.rpc('void_sewing_card', {
    sewing_card_id: cardId,
    reason,
  })
  if (error) throw error
}
