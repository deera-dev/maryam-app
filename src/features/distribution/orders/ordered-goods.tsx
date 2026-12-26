import { formatNumber, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { Order, OrderedModel } from './order-requests'

const texts = messages.order

function describeSets({ sets }: OrderedModel) {
  return sets.map(({ size_id, size_name, set_count, pieces, price, left_out }) => ({
    id: size_id,
    name: `${size_name}, ${texts.setCount.replace('{amount}', formatNumber(set_count))}`,
    facts: joinFacts([
      formatPieces(pieces),
      texts.priceEach.replace('{price}', formatRupiah(price)),
      left_out.length > 0 &&
        texts.without.replace('{colors}', left_out.map(({ name }) => name).join(', ')),
    ]),
  }))
}

function describeSingles({ singles }: OrderedModel) {
  return singles.map(({ id, color_name, size_name, quantity, price }) => ({
    id,
    name: `${color_name}, ${size_name}`,
    facts: joinFacts([
      formatPieces(quantity),
      texts.priceEach.replace('{price}', formatRupiah(price)),
    ]),
  }))
}

export function OrderedGoods({ order }: { order: Order }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.goods}</h2>
      <ul aria-label={texts.goods} className="flex flex-col gap-3">
        {order.models.map((model) => (
          <li key={model.id} className="panel flex flex-col gap-2 p-4">
            <span className="flex flex-wrap justify-between gap-x-4 font-bold">
              <span className="min-w-0 break-words text-lg">
                {joinFacts([model.code, model.period_label])}
              </span>
              <span>{formatRupiah(model.price)}</span>
            </span>
            {[...describeSets(model), ...describeSingles(model)].map((line) => (
              <span key={line.id} className="flex flex-col">
                <span className="break-words font-semibold">{line.name}</span>
                <span className="break-words text-muted-foreground">{line.facts}</span>
              </span>
            ))}
          </li>
        ))}
      </ul>
      <OrderSum order={order} />
    </section>
  )
}

function OrderSum({ order }: { order: Order }) {
  const lines = [
    [formatPieces(order.quantity), order.goods_price],
    [texts.discount, -order.discount],
    [texts.shippingFee, order.shipping_fee],
    [
      messages.orderReturn.returnedPieces.replace(
        '{pieces}',
        formatPieces(order.returned_quantity),
      ),
      -order.returned_price,
    ],
  ].filter(([, amount]) => amount) as [string, number][]
  return (
    <dl className="flex flex-col gap-1 px-4">
      {[...lines, [messages.purchase.total, order.total_price] as const].map(
        ([label, amount]) => (
          <div
            key={label}
            className="flex justify-between gap-4 last:font-bold last:text-lg"
          >
            <dt>{label}</dt>
            <dd>{formatRupiah(amount)}</dd>
          </div>
        ),
      )}
    </dl>
  )
}
