import { expect, it } from 'vitest'
import type { ModelToCard } from './many-cards-requests'
import { manyCardsRules } from './many-cards-rules'
import { addModels, readLines, sameValue, waitingModels } from './typed-models'

const model = (id: string, remaining = 40): ModelToCard => ({
  id,
  code: id,
  cut_on: '2026-12-01',
  wage_level: 'easy',
  is_waiting: true,
  sizes: [{ id: 'midi', name: 'Midi', remaining }],
})
const typed = (ids: string[], perCard: string) =>
  JSON.stringify(ids.map((id) => ({ id, level: '', perCard })))
const problemOf = (models: ModelToCard[], perCard: string) =>
  manyCardsRules(models)
    .safeParse({
      taken_on: '2026-12-02',
      models: typed(
        models.map(({ id }) => id),
        perCard,
      ),
    })
    .error?.issues.map(({ message }) => message)

it('fills bundles and puts the rest on the last card', () => {
  const [line] = readLines(typed(['one'], '12'), [model('one')])
  expect(line?.cards.map(({ quantity }) => quantity)).toEqual([12, 12, 12, 4])
  expect(readLines('broken', [model('one')])).toEqual([])
})

it('keeps to the limits on codes and cards', () => {
  const many = Array.from({ length: 51 }, (_, place) => model(`code-${place}`))
  expect(problemOf(many, '40')).toEqual([
    'Paling banyak 50 kode dan 500 kartu sekali simpan.',
  ])
  expect(problemOf(many.slice(0, 14), '1')).toEqual([
    'Paling banyak 50 kode dan 500 kartu sekali simpan.',
  ])
  expect(problemOf([model('one', 201)], '1')).toEqual([
    'one: Paling banyak 200 kartu sekali bikin.',
  ])
  expect(problemOf(many.slice(0, 50), '40')).toBeUndefined()
})

it('shows a value for all only when every row has it', () => {
  expect(sameValue(['12', '12'])).toBe('12')
  expect(sameValue(['12', '9'])).toBe('')
  expect(sameValue([])).toBe('')
})

it('adds each code once', () => {
  const kept = addModels([], ['one', 'one', 'two'])
  expect(kept.map(({ id }) => id)).toEqual(['one', 'two'])
  expect(waitingModels([model('one'), model('three')], kept)).toEqual(['three'])
})
