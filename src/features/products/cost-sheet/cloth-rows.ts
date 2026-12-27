import {
  addProblem,
  type EntryRow,
  isBlankRow,
  type ReportProblem,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import { messages } from '@/shared/messages'
import { describeUnknownCode } from '@/shared/product-models/model-choices'
import { nameKey } from '../cost-form/typed-costs'
import type { TypedItem } from '../cost-requests'
import { type ClothContext, readCloth } from './cloth-columns'
import type { CostedModels, EnteredCost } from './cost-rows'

const texts = messages.costForm
const sheetTexts = messages.costSheet
const highestPrice = 100_000_000_000

const isFilled = (row: EntryRow) =>
  ['name', 'quantity', 'unit', 'for_pieces', 'price'].some((id) => row[id]?.trim())

function readLine(row: EntryRow, context: ClothContext, report: ReportProblem) {
  const read = readCloth(row, context)
  const { model, part, name, unit, isPanel, quantity, forPieces, price } = read
  const typed = row.model ?? ''
  if (!typed.trim()) report('model', messages.check.choose, true)
  else if (!model) report('model', describeUnknownCode(context.models.choices, typed))
  if (!row.part?.trim()) report('part', messages.check.choose, true)
  else if (!part) report('part', messages.entryTable.unknown)
  else if (model?.recorded.includes(part)) report('part', sheetTexts.clothRecorded)
  if (name.length > 60) report('name', messages.check.tooLong)
  if (!(quantity > 0)) report('quantity', texts.checkQuantity)
  if (!unit) {
    report('unit', isPanel ? messages.fabricLength.noUnit : messages.entryTable.unknown)
  }
  if (!(Number.isInteger(forPieces) && forPieces > 0 && forPieces <= 1_000_000)) {
    report('for_pieces', texts.checkPieces)
  }
  if (price < 1) report('price', texts.checkPrice, true)
  if (price > highestPrice) report('price', messages.purchase.checkPrice)
  if (!model || !part || !unit) return undefined
  const item: TypedItem = {
    part,
    name,
    quantity,
    unit,
    unit_price: price,
    for_pieces: forPieces,
  }
  return { id: model.id, item }
}

export function readClothRows(content: string, context: ClothContext) {
  const problems: RowProblems = {}
  const lines = new Map<string, TypedItem[]>()
  readRows(content).forEach((row, place) => {
    if (isBlankRow(row) || !isFilled(row)) return
    const report: ReportProblem = (column, text, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    const line = readLine(row, context, report)
    if (!line) return
    const kept = lines.get(line.id) ?? []
    const key = nameKey(line.item.part, line.item.name)
    if (kept.some(({ part, name }) => nameKey(part, name) === key)) {
      report('name', texts.twice)
    }
    lines.set(line.id, [...kept, line.item])
  })
  return { problems, lines }
}

export function addLines(
  costs: EnteredCost[],
  lines: Map<string, TypedItem[]>,
): EnteredCost[] {
  const listed = new Set(costs.map(({ product_model_id }) => product_model_id))
  return [
    ...costs.map((cost) => {
      const own = lines.get(cost.product_model_id)
      return own ? { ...cost, lines: own } : cost
    }),
    ...[...lines]
      .filter(([id]) => !listed.has(id))
      .map(([product_model_id, own]) => ({ product_model_id, lines: own })),
  ]
}

export function findWithoutCloth(rows: EntryRow[], models: CostedModels) {
  const listed = new Set(rows.map(({ model = '' }) => models.find(model)?.id))
  return models.choices.filter(
    ({ id, recorded, detailed, typed }) =>
      !listed.has(id) &&
      !recorded.includes('fabric') &&
      !detailed.includes('fabric') &&
      !typed.fabric,
  )
}
