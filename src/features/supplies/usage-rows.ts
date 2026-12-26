import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  type EntryRow,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import { formatSupply } from '@/shared/supplies/supply-names'
import { unitName } from './supply-directory'
import type { UsageDirectory } from './usage-directory'
import { perPieceUnit, readPerPiece, usedInTotal } from './used-amount'

const texts = messages.supplyUsage

export type UsedLine = {
  product_model_id: string
  supply_id: string
  quantity: number
}

export const isWaiting = ({ model, ...others }: EntryRow) =>
  Object.values(others).every((text) => text.trim() === '')

function readAmount(row: EntryRow, directory: UsageDirectory) {
  const model = directory.models.find(row.model ?? '')
  const supply = directory.supplies.find(row.supply ?? '')
  if (row.quantity?.trim()) return readQuantity(row.quantity)
  const perPiece = readPerPiece(row.per_piece ?? '')
  if (!model || !supply || Number.isNaN(perPiece)) return undefined
  return usedInTotal(perPiece, model.pieces, supply.unit)
}

export function usageColumns(directory: UsageDirectory): EntryColumn[] {
  const { models, supplies } = directory
  const unitOf = ({ supply = '' }: EntryRow) => supplies.find(supply)?.unit
  return [
    {
      id: 'model',
      label: messages.cutting.code,
      headings: ['Kode', 'Model', 'Kode produk', 'Artikel'],
      kind: 'choice',
      directory: () => models,
      carriesDown: true,
      detail: ({ model = '' }) => models.find(model)?.detail,
    },
    {
      id: 'supply',
      label: texts.supply,
      headings: ['Nama alat', 'Nama', 'Barang', 'Aksesoris'],
      kind: 'choice',
      directory: () => supplies,
    },
    {
      id: 'per_piece',
      label: texts.perPiece,
      headings: ['Per pcs', 'Per potong', 'Pemakaian per baju'],
      kind: 'quantity',
      unit(row) {
        const unit = unitOf(row)
        return unit && perPieceUnit(unit)
      },
    },
    {
      id: 'quantity',
      label: texts.total,
      headings: ['Jumlah', 'Total', 'Terpakai', 'Qty'],
      kind: 'quantity',
      unit(row) {
        const unit = unitOf(row)
        return unit && unitName(unit)
      },
      hint(row) {
        const amount = row.quantity?.trim() ? undefined : readAmount(row, directory)
        return amount === undefined ? undefined : formatNumber(amount)
      },
    },
  ]
}

export function readUsages(content: string, directory: UsageDirectory) {
  const { models, supplies, left } = directory
  const problems: RowProblems = {}
  const lines = new Map<string, UsedLine>()
  const taken = new Map<string, number>()

  readRows(content).forEach((row, place) => {
    if (isWaiting(row)) return
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    const model = models.find(row.model ?? '')
    const supply = supplies.find(row.supply ?? '')
    const { model: typedModel = '', supply: typedSupply = '' } = row
    if (!typedModel) report('model', messages.check.choose, true)
    else if (!model) report('model', messages.entryTable.unknown)
    if (!typedSupply) report('supply', messages.check.choose, true)
    else if (!supply) report('supply', messages.entryTable.unknown)

    if (row.per_piece?.trim() && Number.isNaN(readPerPiece(row.per_piece))) {
      report('per_piece', messages.purchase.checkQuantity)
    }
    const amount = readAmount(row, directory)
    if (amount === undefined) {
      if (!row.per_piece?.trim()) report('per_piece', texts.checkAmount, true)
      return
    }
    if (!(amount > 0)) report('quantity', messages.purchase.checkQuantity)
    if (!(amount > 0) || !model || !supply) return
    const key = `${model.id} ${supply.id}`
    if (lines.has(key)) report('supply', texts.twice)
    lines.set(key, { product_model_id: model.id, supply_id: supply.id, quantity: amount })

    const all = (taken.get(supply.id) ?? 0) + amount
    taken.set(supply.id, all)
    const remaining = left.get(supply.id) ?? 0
    if (Math.round((all - remaining) * 100) > 0) {
      const amountLeft = formatSupply(remaining, supply.unit)
      report('quantity', messages.cutting.short.replace('{amount}', amountLeft))
    }
  })
  const used = [...lines.values()]
  return {
    problems,
    lines: used,
    models: new Set(used.map(({ product_model_id }) => product_model_id)).size,
  }
}
