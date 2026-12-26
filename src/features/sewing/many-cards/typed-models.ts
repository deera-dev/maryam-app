import { z } from 'zod'
import { type Bundle, splitEvenly, toBundles } from '../bundle-rules'
import type { WageLevel } from '../model-requests'
import type { ModelToCard } from './many-cards-requests'

const typedModels = z.array(
  z.object({ id: z.string(), level: z.string(), perCard: z.string() }),
)

export type TypedModel = z.infer<typeof typedModels>[number]
export type CardLine = {
  typed: TypedModel
  model: ModelToCard
  left: number
  level: WageLevel | ''
  cards: Bundle[]
}

export const mostListed = 30
export const mostCards = 500
export const mostModels = 50

export function readModels(content: string): TypedModel[] {
  try {
    return typedModels.parse(JSON.parse(content))
  } catch {
    return []
  }
}

export function addModels(kept: TypedModel[], ids: string[]) {
  const known = new Set(kept.map(({ id }) => id))
  const added = [...new Set(ids)].filter((id) => !known.has(id))
  return [...kept, ...added.map((id) => ({ id, level: '', perCard: '' }))]
}

export function onlyModels(kept: TypedModel[], ids: string[]) {
  return addModels([], ids).map(
    (blank) => kept.find(({ id }) => id === blank.id) ?? blank,
  )
}

export function waitingModels(models: ModelToCard[], left: TypedModel[] = []) {
  const listed = new Set(left.map(({ id }) => id))
  return models
    .filter(({ id, is_waiting }) => is_waiting && !listed.has(id))
    .map(({ id }) => id)
}

function cardsOf(model: ModelToCard, perCard: string) {
  const choice = { oneColor: false, perCard }
  return toBundles(JSON.stringify({ ...choice, typed: splitEvenly(model, choice) }))
}

export function readLines(content: string, models: ModelToCard[]): CardLine[] {
  const known = new Map(models.map((model) => [model.id, model]))
  return readModels(content).flatMap((typed) => {
    const model = known.get(typed.id)
    if (!model) return []
    return {
      typed,
      model,
      left: model.sizes.reduce((sum, { remaining }) => sum + remaining, 0),
      level: model.wage_level ?? (typed.level as WageLevel | ''),
      cards: cardsOf(model, typed.perCard),
    }
  })
}

export const filledLines = (lines: CardLine[]) =>
  lines.filter(({ cards }) => cards.length > 0)

export const countCards = (lines: CardLine[]) =>
  lines.reduce((sum, { cards }) => sum + cards.length, 0)

export function sameValue(values: string[]) {
  const [first = '', ...others] = values
  return others.every((value) => value === first) ? first : ''
}
