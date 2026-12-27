import type { ReactNode } from 'react'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces, formatSets } from '@/shared/stock/stock-lines'
import { addOneSet } from './pick-rules'
import type { SellableModel, SellableSize } from './sellable-queries'
import { countPieces, lineId, type SoldLine } from './sold-lines'

const texts = messages.selling
const chipClasses =
  'press relative flex min-h-13 min-w-0 flex-col items-start justify-center rounded-3xl bg-wash px-4 py-2 text-left leading-tight outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50'

type SizeChipProps = {
  model: SellableModel
  size: SellableSize
  lines: SoldLine[]
  onAddSet: (model: SellableModel, size: SellableSize) => void
  children: (trigger: ReactNode) => ReactNode
}

export function SizeChip({ model, size, lines, onAddSet, children }: SizeChipProps) {
  const content = (
    <>
      <span className="font-bold">
        {size.name}{' '}
        <span className="text-primary">
          {size.price === null
            ? texts.priceless
            : texts.eachPiece.replace('{price}', formatRupiah(size.price))}
        </span>
      </span>{' '}
      <span className="text-muted-foreground">{describeStock(size)}</span>
      <InCart modelId={model.id} sizeId={size.id} lines={lines} />
    </>
  )
  if (!addOneSet(model, size, lines)) {
    return children(
      <button type="button" className={chipClasses}>
        {content}
      </button>,
    )
  }
  return (
    <button type="button" className={chipClasses} onClick={() => onAddSet(model, size)}>
      {content}
    </button>
  )
}

type InCartProps = { modelId: string; sizeId: string; lines: SoldLine[] }

function InCart({ modelId, sizeId, lines }: InCartProps) {
  const find = (unit: SoldLine['unit']) =>
    lines.filter(({ id }) => id === lineId(modelId, sizeId, unit))
  const sets = find('color_set')[0]?.items[0]?.quantity ?? 0
  const pieces = countPieces(find('single_piece'))
  const amounts = [
    sets > 0 && texts.sets.replace('{amount}', formatNumber(sets)),
    pieces > 0 && formatPieces(pieces),
  ].filter(Boolean)
  if (amounts.length === 0) return null
  return (
    <span className="absolute -top-3 -right-2 rounded-full bg-main px-2.5 font-bold text-on-main shadow-card">
      {amounts.join(', ')}
      <span className="sr-only"> {texts.inCart}</span>
    </span>
  )
}

function describeStock({ colors, quantity, set_count }: SellableSize) {
  return colors.length > 1 && set_count > 0
    ? formatSets(set_count)
    : formatPieces(quantity)
}
