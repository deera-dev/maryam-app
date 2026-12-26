import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { Order } from './order-requests'

const texts = messages.order

export function shortGoods({ status, models }: Order) {
  if (status !== 'new' && status !== 'packed') return []
  return models.flatMap(({ code, items }) =>
    items
      .filter(({ sent, in_stock }) => sent > in_stock)
      .map(({ id, color_name, size_name, sent, in_stock }) => ({
        id,
        name: `${code}, ${color_name}, ${size_name}`,
        amounts: texts.shortAmounts
          .replace('{ordered}', formatNumber(sent))
          .replace('{amount}', formatNumber(in_stock)),
      })),
  )
}

export function ShortGoods({ order }: { order: Order }) {
  const goods = shortGoods(order)
  if (goods.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.short}</h2>
      <p>{texts.shortHint.replace('{place}', order.location_name)}</p>
      <ul aria-label={texts.short} className="panel overflow-hidden px-4">
        {goods.map(({ id, name, amounts }) => (
          <li key={id} className="flex flex-col gap-1 border-b py-3 last:border-b-0">
            <span className="break-words font-bold">{name}</span>
            <span className="text-destructive">{amounts}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
