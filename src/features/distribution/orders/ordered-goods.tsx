import { formatNumber, formatRupiah } from '@/shared/format'
import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { Order, OrderedModel } from './order-requests'

const texts = messages.order

type OrderedLine = {
  id: string
  code: string
  color: string
  size: string
  amount: string
  worth: number
}

function describeAmount(pieces: number, price: number) {
  return joinFacts([
    formatPieces(pieces),
    texts.priceEach.replace('{price}', formatRupiah(price)),
  ])
}

function describeSet({ set_count, left_out }: OrderedModel['sets'][number]) {
  const sets = texts.setCount.replace('{amount}', formatNumber(set_count))
  if (left_out.length === 0) return sets
  const names = left_out.map(({ name }) => name).join(', ')
  return `${sets} ${texts.without.replace('{colors}', names)}`
}

function linesOf(model: OrderedModel): OrderedLine[] {
  const code = joinFacts([model.code, model.period_label])
  return [
    ...model.sets.map((set) => ({
      id: `${model.id}-${set.size_id}`,
      code,
      color: describeSet(set),
      size: set.size_name,
      amount: describeAmount(set.pieces, set.price),
      worth: set.pieces * set.price,
    })),
    ...model.singles.map((single) => ({
      id: `${model.id}-${single.id}`,
      code,
      color: single.color_name,
      size: single.size_name,
      amount: describeAmount(single.quantity, single.price),
      worth: single.quantity * single.price,
    })),
  ]
}

const orderedTable: ListTable<OrderedLine, never> = {
  label: messages.cutting.code,
  name: ({ code }) => code,
  columns: [
    {
      id: 'amount',
      label: messages.sale.counted,
      text: ({ amount }) => amount,
      hasOwnLine: true,
    },
    colorColumn({ text: ({ color }) => color }),
    sizeColumn({ text: ({ size }) => size }),
    { id: 'worth', label: messages.sale.worthInTable, amount: ({ worth }) => worth },
  ],
}

export function OrderedGoods({ order }: { order: Order }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.goods}</h2>
      <RecordTable
        label={texts.goods}
        rows={order.models.flatMap(linesOf)}
        table={orderedTable}
      />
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
