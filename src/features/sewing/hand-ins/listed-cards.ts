import { z } from 'zod'
import { describeMaker } from '../maker-field'
import type { FoundCard } from './hand-in-requests'

const fault = z.object({
  id: z.string(),
  color: z.string(),
  outcome: z.enum(['repair', 'rejected']),
  reason: z.string(),
  quantity: z.string(),
})
const listedCard = z.object({
  id: z.string(),
  number: z.string(),
  name: z.string(),
  maker: z.string().nullable(),
  pieces: z.number(),
  isHandedIn: z.boolean(),
  faults: z.array(fault),
  isIncomplete: z.boolean(),
  note: z.string(),
})

export type ListedCard = z.infer<typeof listedCard>
export type HandInMode = 'inspect' | 'only_hand_in'

export const mostCards = 200

export function readCards(content: string): ListedCard[] {
  try {
    return z.array(listedCard).parse(JSON.parse(content))
  } catch {
    return []
  }
}

type Card = Pick<
  FoundCard,
  'id' | 'number' | 'model_code' | 'size_name' | 'maker_code' | 'maker_name' | 'remaining'
>

export function listCard(card: Card, isHandedIn: boolean): ListedCard {
  return {
    id: card.id,
    number: card.number,
    name: `${card.model_code} · ${card.size_name}`,
    maker: card.maker_code ? describeMaker(card.maker_code, card.maker_name) : null,
    pieces: card.remaining,
    isHandedIn,
    faults: [],
    isIncomplete: false,
    note: '',
  }
}

export function countFaults({ faults }: ListedCard) {
  return faults.reduce((sum, { quantity }) => sum + (Number(quantity) || 0), 0)
}

export function addUp(cards: ListedCard[], mode: HandInMode) {
  const inspected = mode === 'inspect' ? cards.filter((card) => !card.isIncomplete) : []
  return {
    cards: cards.length,
    pieces: cards.reduce((sum, { pieces }) => sum + pieces, 0),
    faults: inspected.reduce((sum, card) => sum + countFaults(card), 0),
  }
}

export function makersOf(cards: ListedCard[], chosen: string | null) {
  return [...new Set(cards.map(({ maker }) => maker ?? chosen))]
}
