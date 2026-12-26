import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { TextColumn } from './list-table'

type GoodsColumn<Row, Sort extends string> = {
  text: (row: Row) => string | null | undefined
  sort?: Sort
  isLong?: boolean
}

function goodsColumn<Row, Sort extends string>(
  id: 'color' | 'size',
  { isLong = false, ...column }: GoodsColumn<Row, Sort>,
): TextColumn<Row, Sort> {
  return {
    id,
    label: messages[id].title,
    ...column,
    ...(isLong ? { hasOwnLine: true, isNamed: true } : { hasOwnColumn: true }),
  }
}

export function colorColumn<Row, Sort extends string = never>(
  column: GoodsColumn<Row, Sort>,
) {
  return goodsColumn('color', column)
}

export function sizeColumn<Row, Sort extends string = never>(
  column: GoodsColumn<Row, Sort>,
) {
  return goodsColumn('size', column)
}

export function listAmounts(items: { name: string; quantity: number }[]) {
  return items
    .map(({ name, quantity }) => `${name} (${formatNumber(Math.abs(quantity))})`)
    .join(', ')
}
