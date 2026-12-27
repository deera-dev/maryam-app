import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { CostItem } from '../cost-requests'
import { type CostRow, readQuantity, sharedParts } from './typed-costs'

const texts = messages.costForm

export function describeSum(row: CostRow) {
  const { part, quantity = '', price = '' } = row
  const isCounted = part === 'fabric' || part === 'supply'
  const many = isCounted ? readQuantity(quantity) : 1
  const each = Number(price)
  const pieces = Number(row.pieces || 1)
  if (isCounted && row.standard && quantity.trim() === '') return texts.uncounted
  if (many === 0 && row.standard) return texts.unused
  if (!(many > 0) || each === 0 || pieces === 0) return null
  if (!isCounted && (!sharedParts.includes(part) || pieces === 1)) return null
  const steps = [
    isCounted ? `${quantity} × ${formatRupiah(each)}` : formatRupiah(each),
    pieces > 1 ? `÷ ${formatNumber(pieces)}` : '',
  ]
  return `${steps.filter(Boolean).join(' ')} = ${texts.each.replace(
    '{amount}',
    formatRupiah(Math.round((many * each) / pieces)),
  )}`
}

export function describeCounted(counted: CostItem | undefined, pieces: number) {
  if (!counted || counted.quantity === 0) return null
  if (counted.counted_pieces === 0) return texts.notCounted
  if (counted.counted_pieces < pieces) {
    return texts.partlyCounted.replace('{pieces}', formatPieces(counted.counted_pieces))
  }
  return null
}
