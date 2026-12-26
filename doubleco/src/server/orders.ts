import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { find } from './database'
import { categoryOf } from './levels'
import { Rejection } from './rejection'

const named = z.object({ id: z.string(), name: z.string() })
const level = z.enum(['easy', 'medium', 'hard'])

export const orderSchema = z.object({
  id: z.string(),
  work_order_id: z.string().nullable(),
  product_model_id: z.string().nullable(),
  code: z.string(),
  ordered_on: z.string(),
  status: z.enum(['draft', 'cutting', 'sewing', 'done', 'cancelled']),
  level: level.nullable(),
  own_wage: z.number().nullable(),
  fabric_id: z.string(),
  fabric_name: z.string(),
  cutter_id: z.string(),
  cutter_name: z.string(),
  combinations: z.array(named),
  pattern_code: z.string().nullable(),
  change_note: z.string().nullable(),
  note: z.string().nullable(),
  photo_path: z.string().nullable(),
  colors: z.array(z.string()),
  has_fabric: z.boolean(),
  cut: z.number(),
  assigned: z.number(),
  submitted: z.number(),
  cards: z.number(),
  sizes: z.array(
    named.extend({
      cut: z.number().nullable(),
      assigned: z.number(),
      submitted: z.number(),
      cards: z.number(),
    }),
  ),
})

export type Order = z.infer<typeof orderSchema>

export async function getOrder(id: string): Promise<Order> {
  const found = await find(supabase.rpc('get_doubleco_order', { order_id: id }))
  const parsed = orderSchema.safeParse(found)
  if (!parsed.success) throw new Rejection('WORK_ORDER_NOT_FOUND')
  return parsed.data
}

export const photoBucket = 'product-photos'

export async function photoUrl(path: string | null) {
  if (path === null) return null
  const { data } = await supabase.storage
    .from(photoBucket)
    .createSignedUrl(`${path}/large.jpg`, 60 * 60)
  return data?.signedUrl ?? null
}

export function showOrder(order: Order) {
  const combination = order.combinations[0]
  const category = order.level && categoryOf(order.level)
  return {
    id: order.id,
    number: order.code,
    orderedOn: order.ordered_on,
    status: order.status,
    productId: order.id,
    productCode: order.code,
    productName: null,
    category,
    fabricId: order.fabric_id,
    fabricName: order.fabric_name,
    seriesId: null,
    seriesName: null,
    fabricCombinationId: combination?.id ?? null,
    fabricCombination: order.combinations.map(({ name }) => name).join(', ') || null,
    cutterId: order.cutter_id,
    cutterName: order.cutter_name,
    patternId: null,
    patternCode: order.pattern_code,
    changeStatus: order.change_note === null ? 'follow_sample' : 'changed',
    changeNotes: order.change_note,
    additionalInfo: order.note,
    wageRate: order.own_wage,
    sizes: order.sizes.map(({ name }) => name),
    colors: order.colors,
    items: order.sizes.map((size) => ({
      id: size.id,
      sizeId: size.id,
      sizeName: size.name,
      colorId: null,
      colorName: null,
      cutQuantity: size.cut,
      assignedQuantity: size.assigned,
      submittedQuantity: size.submitted,
      cardCount: size.cards,
    })),
    totals: { cut: order.cut, assigned: order.assigned, submitted: order.submitted },
    hasCards: order.cards > 0,
    hasPhoto: order.photo_path !== null,
    photoUrl: null as string | null,
    isCut: order.product_model_id !== null,
    hasFabricRecord: order.has_fabric,
  }
}

export async function showOrderWithPhoto(order: Order) {
  return { ...showOrder(order), photoUrl: await photoUrl(order.photo_path) }
}
