import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Enums = Database['public']['Enums']
export type Outcome = Enums['inspection_outcome']
export type Decision = Enums['deduction_decision']

export type CardColor = {
  id: string
  name: string
  quantity: number
  passed: number
  rejected: number
  remaining: number
}
export type InspectionRound = {
  id: string
  round: number
  inspected_on: string
  note: string | null
  created_by_name: string | null
  lines: { outcome: Outcome; reason: string | null; quantity: number }[]
  deduction: { amount: number; decision: Decision } | null
}
export type CardInspection = { items: CardColor[]; rounds: InspectionRound[] }
export type InspectedLine = {
  sewing_card_item_id: string
  outcome: Outcome
  reject_reason_id: string | null
  quantity: number
}
export type Reason = { id: string; name: string; is_sewing_fault: boolean }

export async function getCardInspection(client: AppClient, cardId: string) {
  const { data, error } = await client.rpc('get_card_inspection', {
    sewing_card_id: cardId,
  })
  if (error) throw error
  return data[0] as unknown as CardInspection
}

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

export async function recordInspection(
  client: AppClient,
  cardId: string,
  values: { inspected_on: string; note: string; items: InspectedLine[] },
) {
  const { error } = await client.rpc('record_inspection', {
    sewing_card_id: cardId,
    ...values,
  })
  if (error) throw error
}

export async function voidInspection(client: AppClient, id: string, reason: string) {
  const { error } = await client.rpc('void_inspection', { inspection_id: id, reason })
  if (error) throw error
}

export async function listCardsToInspect(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['quantity_sort'], 'progresses' | 'dates'>,
) {
  const [handed_in_from, handed_in_until] = chosen.dates
  const [progress, other] = chosen.progresses
  const { data, error } = await client.rpc('list_cards_to_inspect', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(progress && !other ? { only_in_repair: progress === 'repair' } : {}),
    ...(handed_in_from ? { handed_in_from } : {}),
    ...(handed_in_until ? { handed_in_until } : {}),
    brand_id: brandId,
  })
  if (error) throw error
  return data
}

export async function listDeductions(
  client: AppClient,
  brandId: string,
  decisions: Decision[],
  { chosen, after_id, ...page }: ListPage<Enums['amount_sort'], 'decisions' | 'dates'>,
) {
  const [inspected_from, inspected_until] = chosen.dates
  const { data, error } = await client.rpc('list_deductions', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(inspected_from ? { inspected_from } : {}),
    ...(inspected_until ? { inspected_until } : {}),
    brand_id: brandId,
    only_decisions: chosen.decisions?.length
      ? (chosen.decisions as Decision[])
      : decisions,
  })
  if (error) throw error
  return data
}

export type Deduction = Awaited<ReturnType<typeof listDeductions>>[number]

export async function decideDeduction(client: AppClient, id: string, decision: Decision) {
  const { error } = await client.rpc('decide_deduction', {
    deduction_proposal_id: id,
    decision,
  })
  if (error) throw error
}
