import { createDirectory } from '@/shared/entry-table/directory'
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
import { describeUnknownCode, modelChoice } from '@/shared/product-models/model-choices'
import type { CostedModel } from './cost-sheet-requests'

const texts = messages.costSheet
const parts = messages.productModelCost
const highest = 100_000_000_000
const amounts = ['known_cost', 'lining_cost', 'embroidery_cost'] as const
const flags = ['without_supplies', 'without_finishing'] as const
const unused = createDirectory([
  { id: 'unused', label: texts.unused, names: ['Tidak', 'Tanpa', 'Tidak ada', 'x'] },
])

export type EnteredCost = { product_model_id: string } & Partial<
  Record<(typeof amounts)[number], number> & Record<(typeof flags)[number], true>
>

export function buildCostedModels(models: CostedModel[]) {
  return createDirectory(models.map((model) => ({ ...model, ...modelChoice(model) })))
}
export type CostedModels = ReturnType<typeof buildCostedModels>

export function costColumns(models: CostedModels): EntryColumn[] {
  const labels = {
    known_cost: { label: texts.known, headings: [texts.known, 'HPP', 'Modal'] },
    lining_cost: { label: parts.lining, headings: [parts.lining, 'Furing', 'Lining'] },
    embroidery_cost: { label: parts.embroidery, headings: [parts.embroidery] },
  }
  return [
    {
      id: 'model',
      label: messages.priceList.code,
      headings: ['Kode', 'Kode model', 'Model', 'Artikel'],
      kind: 'choice',
      directory: () => models,
    },
    ...amounts.map(
      (id): EntryColumn => ({
        id,
        ...labels[id],
        kind: 'money',
        hint: (row) => {
          const now = models.find(row.model ?? '')?.[id]
          return now ? formatNumber(now) : undefined
        },
      }),
    ),
    ...flags.map(
      (id): EntryColumn => ({
        id,
        label: id === 'without_supplies' ? parts.supply : parts.finishing,
        headings: [id === 'without_supplies' ? parts.supply : parts.finishing],
        kind: 'choice',
        directory: () => unused,
      }),
    ),
  ]
}

const isFilled = (row: EntryRow) => [...amounts, ...flags].some((id) => row[id]?.trim())

export function readCosts(content: string, models: CostedModels) {
  const problems: RowProblems = {}
  const costs = new Map<string, EnteredCost>()
  let skipped = 0

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const typed = row.model ?? ''
    const model = models.find(typed)
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    if (!typed.trim()) report('model', messages.check.choose, true)
    else if (!model) report('model', describeUnknownCode(models.choices, typed))
    if (!isFilled(row)) skipped += 1
    if (!model || !isFilled(row)) return
    if (costs.has(model.id)) report('model', texts.twice)

    const cost: EnteredCost = { product_model_id: model.id }
    for (const id of amounts) {
      if (!row[id]?.trim()) continue
      const amount = Number(row[id])
      if (!(amount >= 0 && amount <= highest)) report(id, messages.purchase.checkPrice)
      else if (id !== 'known_cost' && model.is_total) report(id, texts.isTotal)
      else cost[id] = amount
    }
    for (const id of flags) {
      if (!row[id]?.trim()) continue
      if (unused.find(row[id])) cost[id] = true
      else report(id, messages.entryTable.unknown)
    }
    costs.set(model.id, cost)
  })

  return { problems, costs: [...costs.values()], skipped }
}

export function findMissing(rows: EntryRow[], models: CostedModels) {
  const listed = new Set(rows.map(({ model = '' }) => models.find(model)?.id))
  const room = mostRows - rows.filter((row) => !isBlankRow(row)).length
  return models.choices
    .filter(({ id, is_missing }) => is_missing && !listed.has(id))
    .slice(0, Math.max(room, 0))
}
