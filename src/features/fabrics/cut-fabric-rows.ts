import {
  addProblem,
  type EntryRow,
  isBlankRow,
  type ReportProblem,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import type { LengthUnit } from '@/shared/fabrics/fabric-length'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { describeUnknownCode } from '@/shared/product-models/model-choices'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import {
  checkStock,
  type FilledRow,
  type MeasuredRow,
  measure,
} from './cut-fabric-measure'
import { isShared, readUnit } from './cut-fabric-use'
import type { CutFabricContext, UnfilledChoice } from './unfilled-models'

const texts = messages.cutFabric
const lengthTexts = messages.fabricLength

export type FilledCut = {
  product_model_id: string
  usages: { colorway_id: string; unit: LengthUnit; quantity: number }[]
  pieces: { colorway_id: string; quantity: number }[]
}

export function isMainFabric({ models, fabrics }: CutFabricContext, row: EntryRow) {
  const cut = models.find(row.model ?? '')
  return cut !== undefined && fabrics.find(row.fabric ?? '')?.id === cut.main_fabric_id
}

function readRow(
  row: EntryRow,
  { models, fabrics }: CutFabricContext,
  report: ReportProblem,
): FilledRow | undefined {
  const { model = '', fabric: typedFabric = '', color = '' } = row
  const cut = models.find(model)
  const fabric = fabrics.find(typedFabric)
  const colorway = fabric?.colors.find(color)
  const quantity = readQuantity(row.quantity ?? '')
  if (!model.trim()) report('model', messages.check.choose, true)
  else if (!cut) report('model', describeUnknownCode(models.choices, model))
  if (!typedFabric.trim()) report('fabric', messages.check.choose, true)
  else if (!fabric) report('fabric', messages.entryTable.unknown)
  else if (!color.trim()) report('color', messages.check.choose, true)
  else if (!colorway) report('color', texts.unknownColor)
  if (!(quantity > 0)) report('quantity', messages.purchase.checkQuantity)
  const unit = fabric && readUnit(row, fabric.unit)
  if (fabric && !unit) {
    report(
      'unit',
      fabric.unit === 'panel' ? lengthTexts.noUnit : messages.entryTable.unknown,
    )
  }
  const forPieces = isShared(row) ? Number(row.for_pieces) : undefined
  if (forPieces !== undefined && !(Number.isInteger(forPieces) && forPieces > 0)) {
    report('for_pieces', lengthTexts.checkForPieces)
    return undefined
  }
  if (!cut || !fabric || !colorway || !unit || !(quantity > 0)) return undefined
  const typedPieces = (row.pieces ?? '').trim()
  return {
    cut,
    fabric,
    colorway_id: colorway.id,
    quantity,
    unit,
    forPieces,
    typedPieces,
    report,
  }
}

function readPieces(
  rows: FilledRow[],
  { pieces: total, is_handed_over }: UnfilledChoice,
) {
  if (is_handed_over && rows.length > 1) return []
  const pieces = rows.map(({ colorway_id, typedPieces }) => ({
    colorway_id,
    quantity: rows.length === 1 && !typedPieces ? total : Number(typedPieces),
  }))
  const wrong = rows.filter((_, index) => {
    const quantity = pieces[index]?.quantity ?? 0
    return !Number.isInteger(quantity) || quantity < 1
  })
  for (const { typedPieces, report } of wrong) {
    report('pieces', texts.checkPieces, !typedPieces)
  }
  const sum = pieces.reduce((all, { quantity }) => all + quantity, 0)
  if (wrong.length === 0 && sum !== total) {
    const text = texts.otherTotal
      .replace('{sum}', formatNumber(sum))
      .replace('{total}', formatNumber(total))
    for (const { report } of rows) report('pieces', text)
  }
  return pieces
}

function readCut(rows: MeasuredRow[], cut: UnfilledChoice): FilledCut {
  const main = rows.filter(({ fabric }) => fabric.id === cut.main_fabric_id)
  const seen = new Set<string>()
  for (const { colorway_id, report } of rows) {
    if (seen.has(colorway_id)) report('color', texts.sameColor)
    seen.add(colorway_id)
  }
  if (main.length === 0) {
    rows[0]?.report('fabric', texts.missingMain.replace('{fabric}', cut.fabric_name))
  }
  return {
    product_model_id: cut.id,
    usages: rows.map(({ colorway_id, unit, total }) => ({
      colorway_id,
      unit,
      quantity: total,
    })),
    pieces: readPieces(main, cut),
  }
}

export function readCutFabrics(content: string, context: CutFabricContext) {
  const problems: RowProblems = {}
  const filled: FilledRow[] = []
  const listed = new Set<string>()
  const rows = readRows(content)

  rows.forEach((row, place) => {
    if (isBlankRow(row)) return
    const cut = context.models.find(row.model ?? '')
    if (cut) listed.add(cut.id)
    const isTyped = Boolean((row.quantity ?? '').trim() || (row.pieces ?? '').trim())
    if (cut && !isTyped) return
    const read = readRow(row, context, (column, text, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing }),
    )
    if (read) filled.push(read)
  })

  const measured = filled.map((row) =>
    measure(
      row,
      filled.filter(({ cut }) => cut === row.cut),
    ),
  )
  checkStock(measured, context)
  const byCut = new Map<UnfilledChoice, MeasuredRow[]>()
  for (const row of measured) byCut.set(row.cut, [...(byCut.get(row.cut) ?? []), row])
  return {
    problems,
    cuts: [...byCut].map(([cut, cutRows]) => readCut(cutRows, cut)),
    skipped: listed.size - byCut.size,
    forgotten: [...byCut].flatMap(([cut, cutRows]) =>
      cut.combination_ids
        .filter((id) => !cutRows.some(({ fabric }) => fabric.id === id))
        .flatMap((id) => context.fabrics.choices.find((fabric) => fabric.id === id) ?? [])
        .map(({ label }) => ({ code: cut.label, fabric: label })),
    ),
  }
}
