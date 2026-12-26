import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { read } from './database'
import { categoryOf } from './levels'
import { Rejection } from './rejection'

export const cardSchema = z.object({
  id: z.string(),
  number: z.string(),
  step: z.enum(['taken', 'submitted', 'paid', 'cancelled']),
  quantity: z.number(),
  taken_on: z.string(),
  handed_in_on: z.string().nullable(),
  handed_in_at: z.string().nullable(),
  is_incomplete: z.boolean(),
  incomplete_note: z.string().nullable(),
  is_unfinished: z.boolean(),
  inspection_step: z.enum(['pending', 'in_repair', 'done']),
  level: z.enum(['easy', 'medium', 'hard']),
  wage_rate: z.number(),
  print_count: z.number(),
  worker_id: z.string().nullable(),
  sewing_workshop_id: z.string().nullable(),
  maker_code: z.string().nullable(),
  maker_name: z.string().nullable(),
  size_id: z.string(),
  size_name: z.string(),
  colors: z.array(z.string()).nullable(),
  passed: z.number().nullable(),
  rejected: z.number().nullable(),
  inspection_notes: z.array(z.string()),
  order_id: z.string(),
  code: z.string(),
  cutter_name: z.string(),
  fabric_name: z.string(),
  handed_in_by_name: z.string().nullish(),
})

export type Card = z.infer<typeof cardSchema>

const cardListSchema = z.object({
  summary: z.object({
    taken: z.number(),
    submitted: z.number(),
    paid: z.number(),
    unfinished: z.number(),
    cancelled: z.number(),
    all: z.number(),
  }),
  total: z.number(),
  cards: z.array(cardSchema),
})

type CardFilters = {
  status?: string
  search?: string
  order_id?: string
  worker_id?: string
  handed_in_on?: string
  only_to_inspect?: boolean
  numbers?: string[]
  page?: number
  page_size?: number
}

export async function listCards(filters: CardFilters) {
  const brand_id = await brandId()
  const found = await read(supabase.rpc('list_doubleco_cards', { brand_id, ...filters }))
  return cardListSchema.parse(found)
}

export async function getCard(number: string): Promise<Card> {
  const brand_id = await brandId()
  const { data, error } = await supabase.rpc('get_doubleco_card', { brand_id, number })
  if (!error && data === null) throw new Rejection('CARD_NOT_FOUND', { number })
  const found = await read(Promise.resolve({ data, error }))
  return cardSchema.parse(found)
}

export function showCard(card: Card) {
  const isWorkshop = card.sewing_workshop_id !== null
  const maker = { code: card.maker_code, name: card.maker_name }
  const nobody = { code: null, name: null }
  const tailor = isWorkshop ? nobody : maker
  const cmt = isWorkshop ? maker : nobody
  return {
    id: card.id,
    number: card.number,
    status: card.step,
    quantity: card.quantity,
    takenOn: card.taken_on,
    submittedOn: card.handed_in_on,
    submittedAt: card.handed_in_at,
    submittedIncomplete: card.is_incomplete,
    remainingNotes: card.incomplete_note,
    remainingPending: card.is_unfinished,
    inspectionStatus: card.inspection_step,
    category: categoryOf(card.level),
    wageAmount: card.quantity * card.wage_rate,
    printCount: card.print_count,
    tailorId: card.worker_id,
    tailorCode: tailor.code,
    tailorName: tailor.name,
    cmtId: card.sewing_workshop_id,
    cmtCode: cmt.code,
    cmtName: cmt.name,
    cmtRate: isWorkshop ? card.wage_rate : null,
    workOrderItemId: card.size_id,
    sizeName: card.size_name,
    colorName: card.colors?.join(', ') ?? null,
    workOrderId: card.order_id,
    workOrderNumber: card.code,
    productCode: card.code,
    productName: null,
    cutterName: card.cutter_name,
    fabricName: card.fabric_name,
  }
}
