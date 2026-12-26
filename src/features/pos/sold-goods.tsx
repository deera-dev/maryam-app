import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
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

export function SoldGoods({ lines }: { lines: SaleLine[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{texts.goods}</h2>
      <ul aria-label={texts.goods} className="panel overflow-hidden px-4">
        {lines.map((line) => {
          const returned = line.items.reduce((sum, item) => sum + item.returned, 0)
          return (
            <li
              key={line.line_number}
              className="flex flex-col gap-1 border-b py-3.5 last:border-b-0"
            >
              <span className="flex items-baseline justify-between gap-3 font-bold text-lg">
                <span className="min-w-0 break-words">
                  {`${line.code} ${line.size_name}`}
                </span>
                <span className="shrink-0">{formatRupiah(line.amount)}</span>
              </span>
              <span>{describeAmount(line)}</span>
              <span className="break-words text-muted-foreground">
                {line.items
                  .map(({ color_name, quantity }) =>
                    line.unit === 'color_set'
                      ? color_name
                      : `${color_name}: ${formatNumber(quantity)}`,
                  )
                  .join(', ')}
              </span>
              {line.listed_price !== null && line.listed_price !== line.price ? (
                <span className="text-muted-foreground">
                  {messages.selling.usualPrice.replace(
                    '{price}',
                    formatRupiah(line.listed_price),
                  )}
                </span>
              ) : null}
              {returned > 0 ? (
                <span className="font-semibold">
                  {texts.returned.replace('{pieces}', formatPieces(returned))}
                </span>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
