import {
  describeInYards,
  formatLength,
  type LengthUnit,
  toYards,
} from '@/shared/fabrics/fabric-length'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { CostItem } from '../cost-requests'
import { type CostRow, canShare, isPlain, readQuantity } from './typed-costs'

const texts = messages.costForm

export function describeSum(row: CostRow) {
  const { part, quantity = '', price = '' } = row
  const isCounted = part === 'supply'
  const many = isCounted ? readQuantity(quantity) : 1
  const each = Number(price)
  const pieces = Number(row.pieces || 1)
  if (isCounted && row.standard && quantity.trim() === '') return texts.uncounted
  if (many === 0 && row.standard) return texts.unused
  if (!(many > 0) || each === 0 || pieces === 0) return null
  if (!isCounted && (!canShare(row) || pieces === 1)) return null
  const steps = [
    isCounted ? `${quantity} × ${formatRupiah(each)}` : formatRupiah(each),
    pieces > 1 ? `÷ ${formatNumber(pieces)}` : '',
  ]
  return `${steps.filter(Boolean).join(' ')} = ${texts.each.replace(
    '{amount}',
    formatRupiah(Math.round((many * each) / pieces)),
  )}`
}

export function describeCloth(row: CostRow) {
  const { quantity = '', price = '' } = row
  const unit = (row.unit || 'yard') as LengthUnit
  const used = readQuantity(quantity)
  const pieces = Number(row.pieces || 1)
  if (!(used > 0)) return []
  if (isPlain(row)) {
    const sum = describeSum({ ...row, part: 'other' })
    return sum ? [sum, texts.plain] : [texts.plain]
  }
  const inYards = describeInYards(used, unit)
  if (Number(price) === 0 || pieces === 0) return inYards ? [inYards] : []
  const yards = toYards(used, unit)
  const steps = [
    `${formatLength(yards, unit === 'panel' ? 'panel' : 'yard')} × ${formatRupiah(Number(price))}`,
    pieces > 1 ? `÷ ${formatNumber(pieces)}` : '',
  ]
  const each = formatRupiah(Math.round((yards * Number(price)) / pieces))
  return [
    ...(inYards ? [inYards] : []),
    `${steps.filter(Boolean).join(' ')} = ${texts.each.replace('{amount}', each)}`,
  ]
}

export function describeCounted(counted: CostItem | undefined, pieces: number) {
  if (!counted || counted.quantity === 0) return null
  if (counted.counted_pieces === 0) return texts.notCounted
  if (counted.counted_pieces < pieces) {
    return texts.partlyCounted.replace('{pieces}', formatPieces(counted.counted_pieces))
  }
  return null
}
