import type { SupplyUnit } from '@/shared/supplies/supply-names'
import { unitName } from './supply-directory'

const perPiecePattern = /^\d{1,5}([.,]\d{1,4})?$/
const piecesInDozen = 12

export function readPerPiece(typed: string) {
  const text = typed.trim()
  return perPiecePattern.test(text) ? Number(text.replace(',', '.')) : Number.NaN
}

export const perPieceUnit = (unit: SupplyUnit) =>
  unitName(unit === 'dozen' ? 'piece' : unit)

export function usedInTotal(perPiece: number, pieces: number, unit: SupplyUnit) {
  const tenThousandths = Math.round(perPiece * 10_000) * pieces
  const perUnit = unit === 'dozen' ? piecesInDozen : 1
  return Math.ceil(tenThousandths / 100 / perUnit) / 100
}
