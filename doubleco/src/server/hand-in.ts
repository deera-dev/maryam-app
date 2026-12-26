import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { day, defineAction, optionalText, uuid } from './action'
import { getCard } from './cards'
import { run } from './database'
import { weekday } from './days'
import { confirmFirst, Rejection } from './rejection'

export const cardNumber = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^KJ-\d{4}-\d{4,}$/)

export const makerOf = (maker: { tailorId?: string | null; cmtId?: string | null }) => ({
  worker_id: maker.tailorId ?? null,
  sewing_workshop_id: maker.cmtId ?? null,
})
export type Maker = { worker_id: string; sewing_workshop_id: string }

export const handIn = defineAction(
  z.object({
    number: cardNumber,
    tailorId: uuid.nullish(),
    cmtId: uuid.nullish(),
    submittedOn: day,
    incomplete: z.boolean().default(false),
    remainingNotes: optionalText(500),
    confirmed: z.boolean().default(false),
  }),
  async (input) => {
    const card = await getCard(input.number)
    if (card.step === 'cancelled') throw new Rejection('CARD_CANCELLED')
    if (card.step !== 'taken') throw new Rejection('CARD_ALREADY_SUBMITTED')
    if (input.incomplete && !input.remainingNotes) {
      throw new Rejection('REMAINING_NOTES_REQUIRED')
    }
    const isSunday = weekday(input.submittedOn) === 0
    confirmFirst(isSunday ? [{ code: 'SUNDAY_IS_HOLIDAY' }] : [], input.confirmed)
    const maker =
      input.tailorId || input.cmtId
        ? makerOf(input)
        : { worker_id: card.worker_id, sewing_workshop_id: card.sewing_workshop_id }
    await run(
      supabase.rpc('hand_in_sewing_card', {
        sewing_card_id: card.id,
        ...(maker as Maker),
        handed_in_on: input.submittedOn,
        is_incomplete: input.incomplete,
        ...(input.incomplete && input.remainingNotes
          ? { incomplete_note: input.remainingNotes }
          : {}),
      }),
    )
    return { number: input.number }
  },
)
