import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import {
  type Actions,
  category,
  day,
  defineAction,
  nothing,
  optionalText,
  uuid,
} from './action'
import { brandId } from './brand'
import { read, run } from './database'
import { levelOf } from './levels'
import { previewNumber, showChoices } from './order-choices'
import { getOrder, orderSchema, showOrder, showOrderWithPhoto } from './orders'
import { readOffsets } from './print-offsets'
import { Rejection } from './rejection'
import { storePhoto } from './store-photo'
import { showThp } from './thp'

const orderListSchema = z.object({
  summary: z.object({
    active: z.number(),
    done: z.number(),
    cancelled: z.number(),
    all: z.number(),
  }),
  total: z.number(),
  orders: z.array(orderSchema),
})

const listFilters = z.object({
  status: z.string().default('active'),
  search: z.string().max(60).default(''),
  fabricId: uuid.nullish(),
  cutterId: uuid.nullish(),
  category: category.nullish(),
  sort: z.string().default('number_desc'),
  page: z.number().default(1),
  pageSize: z.number().default(20),
})

export async function listOrders(filters: z.input<typeof listFilters>) {
  const chosen = listFilters.parse(filters)
  const found = await read(
    supabase.rpc('list_doubleco_orders', {
      brand_id: await brandId(),
      status: chosen.status,
      search: chosen.search,
      ...(chosen.fabricId ? { fabric_id: chosen.fabricId } : {}),
      ...(chosen.cutterId ? { cutter_id: chosen.cutterId } : {}),
      ...(chosen.category ? { level: levelOf(chosen.category) } : {}),
      sort: chosen.sort,
      page: chosen.page,
      page_size: chosen.pageSize,
    }),
  )
  return orderListSchema.parse(found)
}

const label = (max: number) => z.string().trim().min(1).max(max)

const formInput = {
  orderedOn: day,
  category: category.nullable(),
  fabric: label(60),
  fabricCode: optionalText(3),
  cutter: label(60),
  pattern: optionalText(40),
  combination: optionalText(200),
  changeStatus: z.enum(['changed', 'follow_sample']),
  changeNotes: optionalText(1000),
  additionalInfo: optionalText(1000),
  sizes: z.array(label(30)).max(30).optional(),
}
const formSchema = z.object({ id: uuid.optional(), ...formInput })

async function saveOrder({
  id = crypto.randomUUID(),
  ...form
}: z.output<typeof formSchema>) {
  await run(
    supabase.rpc('save_doubleco_order', {
      order_id: id,
      brand_id: await brandId(),
      cutter_name: form.cutter,
      ordered_on: form.orderedOn,
      fabric_name: form.fabric,
      ...(form.fabricCode ? { short_code: form.fabricCode } : {}),
      ...(form.combination ? { combination_name: form.combination } : {}),
      ...(form.sizes ? { size_names: form.sizes } : {}),
      ...(form.pattern ? { pattern_code: form.pattern } : {}),
      ...(form.changeStatus === 'changed' && form.changeNotes
        ? { change_note: form.changeNotes }
        : {}),
      ...(form.additionalInfo ? { note: form.additionalInfo } : {}),
      ...(form.category ? { level: levelOf(form.category) } : {}),
    }),
  )
  return { id }
}

const withId = z.object({ id: uuid })
const withReason = z.object({ id: uuid, reason: label(200) })

const voidOrder = (withCards: boolean) =>
  defineAction(withReason, async ({ id, reason }) => {
    await run(
      supabase.rpc('void_doubleco_order', {
        order_id: id,
        reason,
        with_cards: withCards,
      }),
    )
    return { id }
  })

export const workOrderActions: Actions = {
  list: defineAction(listFilters, async (filters) => {
    const { summary, total, orders } = await listOrders(filters)
    return {
      summary,
      total,
      page: filters.page,
      pageSize: filters.pageSize,
      workOrders: orders.map(showOrder),
    }
  }),
  get: defineAction(withId, async ({ id }) => showOrderWithPhoto(await getOrder(id))),
  form_options: defineAction(nothing, showChoices),
  preview_number: defineAction(
    z.object({
      id: uuid.optional(),
      cutter: z.string(),
      fabric: z.string(),
      fabricCode: optionalText(20),
    }),
    previewNumber,
  ),
  create: defineAction(formSchema, saveOrder),
  update: defineAction(formSchema.extend({ id: uuid }), saveOrder),
  cancel: voidOrder(false),
  delete: voidOrder(false),
  force_delete: voidOrder(true),
  print: defineAction(withId, async ({ id }) => {
    const [workOrder, offsets] = await Promise.all([
      getOrder(id).then(showOrderWithPhoto),
      readOffsets('work_order_card'),
    ])
    return { workOrder, offsets }
  }),
  thp: defineAction(withId, ({ id }) => showThp(id)),
  set_wage_rate: defineAction(
    z.object({ id: uuid, rate: z.number().int().min(1).max(10_000_000).nullable() }),
    async ({ id, rate }) => ({
      count: await read(
        supabase.rpc('save_doubleco_wage', {
          order_id: id,
          ...(rate === null ? {} : { own_wage: rate }),
        }),
      ),
    }),
  ),
  set_photo: defineAction(
    z.object({ id: uuid, file: z.instanceof(File) }),
    async ({ id, file }) => {
      const order = await getOrder(id)
      if (order.status === 'cancelled') throw new Rejection('WORK_ORDER_CANCELLED')
      const photoId = await storePhoto(
        `${await brandId()}/${order.product_model_id ?? order.id}`,
        file,
      )
      await run(supabase.rpc('set_doubleco_photo', { order_id: id, photo_id: photoId }))
      return { id }
    },
  ),
  remove_photo: defineAction(withId, async ({ id }) => {
    await run(
      supabase.rpc('set_doubleco_photo', {
        order_id: id,
        photo_id: null as unknown as string,
      }),
    )
    return { id }
  }),
}
