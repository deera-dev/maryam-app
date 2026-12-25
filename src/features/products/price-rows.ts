import { plainText } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  type EntryRow,
  isBlankRow,
  mostRows,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { PricedModels } from './priced-models'

const texts = messages.priceList

export type EnteredPrice = { product_model_id: string; size_id: string; price: number }

export function priceColumns(models: PricedModels): EntryColumn[] {
  const sizeOf = (row: EntryRow, sizeId: string) =>
    models.find(row.model ?? '')?.sizes.find(({ id }) => id === sizeId)
  return [
    {
      id: 'model',
      label: texts.code,
      headings: ['Kode', 'Model', 'Nama', 'Artikel'],
      kind: 'choice',
      directory: () => models,
    },
    ...models.sizes.map(
      ({ id, name }): EntryColumn => ({
        id,
        label: name,
        headings: [name, `Harga ${name}`],
        kind: 'money',
        hint(row) {
          const size = sizeOf(row, id)
          if (!size) return undefined
          return size.price === null ? texts.noPrice : formatNumber(size.price)
        },
        isClosed: (row) => models.find(row.model ?? '') !== undefined && !sizeOf(row, id),
      }),
    ),
  ]
}

function describeUnknown(models: PricedModels, typed: string) {
  const code = plainText(typed)
  return models.choices.filter((model) => plainText(model.code) === code).length > 1
    ? texts.twoYears
    : messages.entryTable.unknown
}

export function readPrices(content: string, models: PricedModels) {
  const problems: RowProblems = {}
  const prices = new Map<string, EnteredPrice>()
  let skipped = 0

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const typed = row.model ?? ''
    const model = models.find(typed)
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    if (!typed.trim()) report('model', messages.check.choose, true)
    else if (!model) report('model', describeUnknown(models, typed))

    const filled = models.sizes.filter(({ id }) => row[id])
    if (filled.length === 0) skipped += 1
    for (const { id, name } of filled) {
      const price = Number(row[id])
      if (!(price > 0)) report(id, messages.purchase.checkPrice)
      if (!model || !(price > 0)) continue
      if (!model.sizes.some((size) => size.id === id)) {
        report(id, texts.noSize.replace('{size}', name))
        continue
      }
      const known = prices.get(`${model.id}|${id}`)
      if (known && known.price !== price) report(id, texts.twoPrices)
      prices.set(`${model.id}|${id}`, { product_model_id: model.id, size_id: id, price })
    }
  })

  return { problems, prices: [...prices.values()], skipped }
}

export function findUnpriced(rows: EntryRow[], models: PricedModels) {
  const listed = new Set(rows.map(({ model = '' }) => models.find(model)?.id))
  const room = mostRows - rows.filter((row) => !isBlankRow(row)).length
  return models.choices
    .filter(
      ({ id, sizes }) => !listed.has(id) && sizes.some(({ price }) => price === null),
    )
    .slice(0, Math.max(room, 0))
}

export function fillLikeFirst(rows: EntryRow[], models: PricedModels): EntryRow[] {
  const [first = {}] = rows
  return rows.map((row) => {
    const model = models.find(row.model ?? '')
    if (!model || models.sizes.some(({ id }) => row[id])) return row
    const filled = model.sizes.map(({ id }) => [id, first[id] ?? ''])
    return { ...row, ...Object.fromEntries(filled) }
  })
}
