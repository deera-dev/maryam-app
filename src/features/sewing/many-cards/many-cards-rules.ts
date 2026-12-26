import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { mostCardsOfModel } from '../bundle-rules'
import type { ManyCards, ModelToCard } from './many-cards-requests'
import {
  type CardLine,
  countCards,
  filledLines,
  mostCards,
  mostModels,
  readLines,
} from './typed-models'

const texts = messages.manyCards
const typedCards = z.object({ taken_on: z.string(), models: z.string() })

export type ManyCardsInput = z.input<typeof typedCards>

function findProblem(lines: CardLine[]) {
  if (lines.length === 0) return texts.checkFilled
  const unleveled = lines.filter(({ level }) => level === '').length
  if (unleveled > 0) return texts.checkLevels.replace('{amount}', String(unleveled))
  const crowded = lines.find(({ cards }) => cards.length > mostCardsOfModel)
  if (crowded) {
    return messages.error.aboutItem
      .replace('{item}', crowded.model.code)
      .replace('{problem}', messages.issueCards.tooMany)
  }
  const isTooMuch = lines.length > mostModels || countCards(lines) > mostCards
  return isTooMuch ? texts.tooMany : null
}

export function manyCardsRules(models: ModelToCard[]) {
  return typedCards.transform((typed, context): ManyCards => {
    const lines = filledLines(readLines(typed.models, models))
    const problem = findProblem(lines)
    if (problem) {
      context.addIssue({ code: 'custom', path: ['models'], message: problem })
    }
    const { taken_on } = typed
    if (
      taken_on === '' ||
      taken_on > today() ||
      lines.some(({ model }) => taken_on < model.cut_on)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['taken_on'],
        message: messages.issueCards.checkDay,
      })
    }
    return {
      taken_on,
      models: lines.flatMap(({ model, level, cards }) =>
        level ? { product_model_id: model.id, wage_level: level, cards } : [],
      ),
    }
  })
}

export type ManyCardsOutput = z.output<ReturnType<typeof manyCardsRules>>
