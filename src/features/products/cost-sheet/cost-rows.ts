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
import type { TypedItem } from '../cost-requests'
import { type CostedModel, type SheetPart, sheetParts } from './cost-sheet-requests'

const texts = messages.costSheet
const parts = messages.productModelCost
const highest = 100_000_000_000
const amounts = ['known_cost', ...sheetParts] as const
const unused = createDirectory([
  { id: 'unused', label: texts.unused, names: ['Tidak', 'Tanpa', 'Tidak ada', 'x'] },
])

export type EnteredCost = {
  product_model_id: string
  known_cost?: number
  typed?: Partial<Record<SheetPart, number>>
  lines?: TypedItem[]
  without_supplies?: true
  without_finishing?: boolean
}

export function buildCostedModels(models: CostedModel[]) {
  return createDirectory(models.map((model) => ({ ...model, ...modelChoice(model) })))
}
export type CostedModels = ReturnType<typeof buildCostedModels>

export function costColumns(models: CostedModels): EntryColumn[] {
  const headings = {
    known_cost: ['HPP', 'Modal'],
    fabric: ['Bahan'],
    cutting: ['Potong'],
    sewing: ['Jahit'],
    finishing: [],
    lining: ['Furing', 'Lining'],
    embroidery: [],
  }
  return [
    {
      id: 'model',
      label: messages.priceList.code,
      headings: ['Kode', 'Kode model', 'Model', 'Artikel'],
      kind: 'choice',
      directory: () => models,
    },
    ...amounts.map((id): EntryColumn => {
      const label = id === 'known_cost' ? texts.known : parts[id]
      return {
        id,
        label,
        headings: [label, ...headings[id]],
        kind: 'money',
        hint: (row) => {
          const now = models.find(row.model ?? '')
          if (id !== 'known_cost' && now?.recorded.includes(id)) return texts.recorded
          const amount = id === 'known_cost' ? now?.known_cost : now?.typed[id]
          return amount ? formatNumber(amount) : undefined
        },
      }
    }),
    {
      id: 'without_supplies',
      label: parts.supply,
      headings: [parts.supply],
      kind: 'choice',
      directory: () => unused,
      isShort: true,
    },
  ]
}

const isFilled = (row: EntryRow) =>
  [...amounts, 'without_supplies'].some((id) => row[id]?.trim())

type Lines = Map<string, TypedItem[]>

export function readCosts(content: string, models: CostedModels, lines: Lines) {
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
      else if (id === 'known_cost') cost.known_cost = amount
      else if (model.recorded.includes(id)) report(id, texts.isRecorded)
      else if (lines.get(model.id)?.some(({ part }) => part === id)) {
        report(id, texts.isInCloth)
      } else if (model.detailed.includes(id)) report(id, texts.isDetailed)
      else {
        cost.typed = { ...cost.typed, [id]: amount }
        if (id === 'finishing') cost.without_finishing = amount === 0
      }
    }
    if (row.without_supplies?.trim()) {
      if (unused.find(row.without_supplies)) cost.without_supplies = true
      else report('without_supplies', messages.entryTable.unknown)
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
