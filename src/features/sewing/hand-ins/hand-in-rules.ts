import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { isFilled, toLines } from '../inspections/inspected-pieces'
import { type KeptMaker, noMaker } from '../kept-maker'
import type { CardHandIn } from './hand-in-requests'
import { type HandInMode, type ListedCard, readCards } from './listed-cards'

const texts = messages.handIns

export function readMaker(content: string): KeptMaker {
  return content ? (JSON.parse(content) as KeptMaker) : noMaker
}

function findProblem(card: ListedCard, mode: HandInMode) {
  if (mode === 'only_hand_in') return card.isHandedIn ? texts.onlyInspected : null
  if (card.isIncomplete || card.faults.every(isFilled)) return null
  return messages.inspection.checkFaults
}

export const handInRules = (mode: HandInMode) =>
  z
    .object({
      maker: z.string().transform(readMaker),
      day: z
        .string()
        .refine((day) => day !== '' && day <= today(), messages.error.dayToCome),
      cards: z
        .string()
        .transform(readCards)
        .refine((cards) => cards.length > 0, texts.checkCards),
    })
    .superRefine(({ maker, cards }, context) => {
      if (!maker.code && cards.some((card) => !card.maker)) {
        context.addIssue({
          code: 'custom',
          path: ['maker'],
          message: messages.error.cardNeedsSewer,
        })
      }
      for (const card of cards) {
        const problem = findProblem(card, mode)
        if (!problem) continue
        context.addIssue({
          code: 'custom',
          path: ['cards'],
          message: `${card.number}: ${problem}`,
        })
        return
      }
    })

export type HandInInput = z.input<ReturnType<typeof handInRules>>
export type HandInOutput = z.output<ReturnType<typeof handInRules>>

export function toHandIns(cards: ListedCard[], mode: HandInMode): CardHandIn[] {
  return cards.toReversed().map((card) => ({
    sewing_card_id: card.id,
    is_incomplete: card.isIncomplete,
    incomplete_note: card.note,
    faults: mode === 'inspect' && !card.isIncomplete ? toLines([], card.faults) : null,
  }))
}
