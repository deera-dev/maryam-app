import { plainText } from '@/shared/entry-table/directory'
import {
  addProblem,
  type EntryRow,
  isBlankRow,
  type ReportProblem,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import type { MissingItem } from '@/shared/entry-table/missing-panel'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import type { FabricDirectory } from './fabric-directory'
import { checkNewFabric, type NewFabrics } from './new-fabrics'
import { createColorFinder, type FoundColor } from './receipt-colors'
import type { QuantityUnit } from './receive-requests'

export type ReceiptLine = FoundColor & {
  fabric_id: string
  quantity: number
  unit: QuantityUnit
  unit_price: number | null
}

type ReceiptContext = {
  fabrics: FabricDirectory
  newFabrics: NewFabrics
  newColors: string[]
  unit: QuantityUnit
  isOpening?: boolean
}

function readAmounts(
  row: EntryRow,
  unit: FabricUnit,
  isOpening: boolean,
  report: ReportProblem,
) {
  const quantity = readQuantity(row.quantity ?? '')
  const isUnpriced = isOpening && !row.price
  const unit_price = isUnpriced ? null : Number(row.price ?? '')
  const hasPrice = unit_price === null || unit_price > 0
  const isWhole = unit !== 'panel' || Number.isInteger(quantity)
  if (!(quantity > 0)) report('quantity', messages.purchase.checkQuantity)
  else if (!isWhole) report('quantity', messages.receiveFabric.wholePanels)
  if (!hasPrice) report('price', messages.purchase.checkPrice, !row.price)
  return quantity > 0 && isWhole && hasPrice ? { quantity, unit_price } : undefined
}

function checkAdded(fabrics: FabricDirectory, newFabrics: NewFabrics, keys: string[]) {
  const added = keys.flatMap((key) => newFabrics[key] ?? [])
  const codes = [...fabrics.shortCodes, ...added.map(({ short_code }) => short_code)]
  return {
    added,
    addedProblems: Object.fromEntries(
      added.map((fabric) => [fabric.id, checkNewFabric(fabric, codes)]),
    ),
  }
}

export function readReceipt(content: string, context: ReceiptContext) {
  const { fabrics, newFabrics, newColors, unit, isOpening = false } = context
  const problems: RowProblems = {}
  const lines: ReceiptLine[] = []
  const missingFabrics = new Map<string, MissingItem>()
  const units = new Set<FabricUnit>()
  const usedKeys = new Set<string>()
  const prices = new Map<string, number | null>()
  const colors = createColorFinder(fabrics, newColors)
  let skipped = 0

  function readRow(row: EntryRow, isSkipped: boolean, report: ReportProblem) {
    const typed = (row.fabric ?? '').trim()
    const key = plainText(typed)
    const known = fabrics.find(typed)
    const fabric = known ?? newFabrics[key]
    if (!key) report('fabric', messages.check.choose, true)
    else if (!fabric) {
      missingFabrics.set(key, { key, label: typed })
      report('fabric', messages.entryTable.unlisted)
    }
    if (!fabric) return
    if (!known) usedKeys.add(key)
    units.add(fabric.unit)

    const color = colors.find(row, fabric.id, report)
    const amounts = isSkipped
      ? undefined
      : readAmounts(row, fabric.unit, isOpening, report)
    if (!color || !amounts) return
    const lot = color.colorway_id ?? `${fabric.id}|${plainText(row.color ?? '')}`
    const price = prices.get(lot) ?? amounts.unit_price
    prices.set(lot, price)
    if (!isOpening && price !== amounts.unit_price) {
      report('price', messages.receiveFabric.twoPrices)
    }
    lines.push({
      fabric_id: fabric.id,
      ...color,
      ...amounts,
      unit: fabric.unit === 'panel' ? 'panel' : unit,
    })
  }

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const isSkipped = (row.quantity ?? '').trim() === ''
    if (isSkipped) skipped += 1
    readRow(row, isSkipped, (column, text, isMissing = false) => {
      if (!(isSkipped && isMissing))
        addProblem(problems, place, column, { text, isMissing })
    })
  })

  return {
    problems,
    lines,
    skipped,
    units,
    usedKeys: [...usedKeys],
    ...checkAdded(fabrics, newFabrics, [...usedKeys]),
    missingFabrics: [...missingFabrics.values()],
    missingColors: [...colors.missing.values()],
  }
}

export type Receipt = ReturnType<typeof readReceipt>
