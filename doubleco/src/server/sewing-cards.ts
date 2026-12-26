import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import {
  type Actions,
  day,
  defineAction,
  nothing,
  optionalText,
  reason,
  uuid,
} from './action'
import { showBoard } from './board'
import { bundle, issueUncarded, recordBundles } from './card-bundles'
import { type Card, getCard, listCards, showCard } from './cards'
import { run } from './database'
import { today } from './days'
import { cardNumber, handIn, type Maker, makerOf } from './hand-in'
import { inspectCard, showInspections, voidLastInspection } from './inspections'
import { listMakers } from './makers'
import { readOffsets } from './print-offsets'

const byNumber = z.object({ number: cardNumber })
const withReason = z.object({ number: cardNumber, reason })

const listFilters = z.object({
  status: z.string().default('taken'),
  search: z.string().trim().max(60).default(''),
  workOrderId: uuid.nullish(),
  tailorId: uuid.nullish(),
  submittedOn: day.nullish(),
  needsInspection: z.boolean().default(false),
  page: z.number().default(1),
  pageSize: z.number().default(20),
})

const changeCard = (change: (card: Card, reason: string) => Promise<void>) =>
  defineAction(withReason, async ({ number, reason }) => {
    await change(await getCard(number), reason)
    return { number }
  })

export const sewingCardActions: Actions = {
  board: defineAction(nothing, showBoard),
  list: defineAction(listFilters, async (filters) => {
    const { summary, total, cards } = await listCards({
      status: filters.status,
      search: filters.search,
      ...(filters.workOrderId ? { order_id: filters.workOrderId } : {}),
      ...(filters.tailorId ? { worker_id: filters.tailorId } : {}),
      ...(filters.submittedOn ? { handed_in_on: filters.submittedOn } : {}),
      only_to_inspect: filters.needsInspection,
      page: filters.page,
      page_size: filters.pageSize,
    })
    return {
      summary,
      total,
      page: filters.page,
      pageSize: filters.pageSize,
      cards: cards.map(showCard),
    }
  }),
  record_bundles: defineAction(
    z.object({
      workOrderId: uuid,
      takenOn: day,
      bundles: z.array(bundle).min(1).max(200),
    }),
    ({ workOrderId, takenOn, bundles }) => recordBundles(workOrderId, takenOn, bundles),
  ),
  issue_for_work_order: defineAction(
    z.object({ workOrderId: uuid, takenOn: day }),
    ({ workOrderId, takenOn }) => issueUncarded(workOrderId, takenOn),
  ),
  update: defineAction(
    withReason.extend({
      quantity: z.number().int().min(1).max(100_000).nullish(),
      tailorId: uuid.nullish(),
      cmtId: uuid.nullish(),
    }),
    async (input) => {
      const card = await getCard(input.number)
      const isMoved = Boolean(input.tailorId ?? input.cmtId)
      const maker = isMoved
        ? makerOf(input)
        : { worker_id: card.worker_id, sewing_workshop_id: card.sewing_workshop_id }
      await run(
        supabase.rpc('correct_doubleco_card', {
          sewing_card_id: card.id,
          quantity: input.quantity ?? card.quantity,
          ...(maker as Maker),
          reason: input.reason,
        }),
      )
      return { number: input.number }
    },
  ),
  cancel: changeCard((card, given) =>
    run(supabase.rpc('void_sewing_card', { sewing_card_id: card.id, reason: given }), {
      KJ009: 'CARD_CANNOT_BE_CANCELLED',
    }),
  ),
  submit: handIn,
  unsubmit: changeCard((card, given) =>
    run(
      supabase.rpc('undo_sewing_card_hand_in', {
        sewing_card_id: card.id,
        reason: given,
      }),
    ),
  ),
  deliver_remaining: defineAction(byNumber, async ({ number }) => {
    const card = await getCard(number)
    await run(supabase.rpc('complete_sewing_card', { sewing_card_id: card.id }))
    return { number }
  }),
  inspect: defineAction(
    z.object({
      number: cardNumber,
      ok: z.number().int().min(0),
      repairable: z.number().int().min(0),
      defective: z.number().int().min(0),
      rejectReasonId: uuid.nullish(),
      notes: optionalText(500),
      inspectedOn: day,
    }),
    async (input) => {
      await inspectCard(await getCard(input.number), input)
      return { number: input.number }
    },
  ),
  delete_inspection: changeCard((card, given) => voidLastInspection(card.id, given)),
  lookup: defineAction(byNumber, async ({ number }) => {
    const card = await getCard(number)
    return {
      ...showCard(card),
      submittedByName: card.handed_in_by_name ?? null,
      inspections: await showInspections(card.id),
    }
  }),
  scan_options: defineAction(nothing, async () => ({
    ...(await listMakers()),
    today: today(),
  })),
  print: defineAction(
    z.object({ numbers: z.array(cardNumber).min(1).max(200) }),
    async ({ numbers }) => {
      const [{ cards }, offsets] = await Promise.all([
        listCards({ numbers, status: 'all', page_size: 200 }),
        readOffsets('sewing_card'),
      ])
      const place = (card: Card) => numbers.indexOf(card.number)
      return {
        cards: cards.toSorted((a, b) => place(a) - place(b)).map(showCard),
        missing: numbers.filter(
          (number) => !cards.some((card) => card.number === number),
        ),
        offsets,
      }
    },
  ),
  record_print: defineAction(
    z.object({ numbers: z.array(cardNumber).min(1).max(200) }),
    async ({ numbers }) => {
      const { cards } = await listCards({ numbers, status: 'all', page_size: 200 })
      await run(
        supabase.rpc('record_sewing_card_prints', {
          sewing_card_ids: cards.map((card) => card.id),
        }),
      )
      return { count: cards.length }
    },
  ),
}
