import { formatNumber, formatRupiah } from '@/shared/format'
import { listAmounts } from '@/shared/list/goods-columns'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { GoodsTable } from '@/shared/sale-goods/goods-table'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { SaleLine } from './sale-requests'

const texts = messages.sale

function describeAmount({ unit, set_count, quantity, price }: SaleLine) {
  const pieces = formatPieces(quantity)
  const sets = messages.selling.sets.replace('{amount}', formatNumber(set_count ?? 0))
  return messages.selling.times
    .replace('{amount}', unit === 'color_set' ? `${sets}, ${pieces}` : pieces)
    .replace('{price}', formatRupiah(price))
}

function listColors({ unit, items }: SaleLine) {
  return unit === 'color_set'
    ? items.map(({ color_name }) => color_name).join(', ')
    : listAmounts(items.map(({ color_name: name, quantity }) => ({ name, quantity })))
}

function describeLine({ items, price, listed_price }: SaleLine) {
  const returned = items.reduce((sum, item) => sum + item.returned, 0)
  return joinFacts([
    listed_price !== null &&
      listed_price !== price &&
      messages.selling.usualPrice.replace('{price}', formatRupiah(listed_price)),
    returned > 0 && texts.returned.replace('{pieces}', formatPieces(returned)),
  ])
}

export function SoldGoods({ lines }: { lines: SaleLine[] }) {
  return (
    <GoodsTable
      goods={lines.map((line) => ({
        id: String(line.line_number),
        code: line.code,
        colors: listColors(line),
        size: line.size_name,
        worth: line.amount,
        amount: describeAmount(line),
        fact: describeLine(line),
      }))}
    />
  )
}
