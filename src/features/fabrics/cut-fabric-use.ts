import type { EntryRow } from '@/shared/entry-table/entry-rows'
import {
  formatLength,
  type LengthUnit,
  type Share,
  totalUse,
  toYards,
} from '@/shared/fabrics/fabric-length'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { unitDirectory } from '@/shared/fabrics/unit-directory'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'

const texts = messages.fabricLength

export const isShared = ({ for_pieces = '' }: EntryRow) => for_pieces.trim() !== ''

export function readUnit({ unit = '' }: EntryRow, fabricUnit: FabricUnit) {
  if (fabricUnit === 'panel') return unit.trim() ? undefined : 'panel'
  return unit.trim() ? unitDirectory.find(unit)?.id : 'yard'
}

export function takeFromStock(
  quantity: number,
  unit: LengthUnit,
  share: Share | undefined,
) {
  const total = share ? totalUse(quantity, share) : quantity
  return { total, inStock: toYards(total, unit, 2) }
}

export function describeRow(row: EntryRow, fabricUnit: FabricUnit, cutPieces: number) {
  const unit = readUnit(row, fabricUnit)
  const quantity = readQuantity(row.quantity ?? '')
  if (!unit || !(quantity > 0) || (unit === fabricUnit && !isShared(row)))
    return undefined
  const forPieces = Number(row.for_pieces)
  const pieces = Number(row.pieces?.trim() || cutPieces)
  if (isShared(row) && !(forPieces > 0 && pieces > 0)) return undefined
  const share = isShared(row) ? { forPieces, pieces } : undefined
  const { inStock } = takeFromStock(quantity, unit, share)
  const amount = formatLength(Number(inStock.toFixed(2)), fabricUnit)
  return share
    ? texts.forAll.replace('{amount}', amount).replace('{pieces}', String(pieces))
    : `= ${amount}`
}
