import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { GoodsList } from '@/shared/sale-goods/goods-list'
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

function describeLine({ unit, items, price, listed_price }: SaleLine) {
  const returned = items.reduce((sum, item) => sum + item.returned, 0)
  const colors = items.map(({ color_name, quantity }) =>
    unit === 'color_set' ? color_name : `${color_name}: ${formatNumber(quantity)}`,
  )
  return [
    colors.join(', '),
    ...(listed_price !== null && listed_price !== price
      ? [messages.selling.usualPrice.replace('{price}', formatRupiah(listed_price))]
      : []),
    ...(returned > 0 ? [texts.returned.replace('{pieces}', formatPieces(returned))] : []),
  ]
}

export function SoldGoods({ lines }: { lines: SaleLine[] }) {
  return (
    <GoodsList
      goods={lines.map((line) => ({
        id: line.line_number,
        name: `${line.code} ${line.size_name}`,
        worth: line.amount,
        amount: describeAmount(line),
        facts: describeLine(line),
      }))}
    />
  )
}
