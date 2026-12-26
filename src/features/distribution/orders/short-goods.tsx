import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'
import type { Order } from './order-requests'

const texts = messages.order

type ShortItem = Order['models'][number]['items'][number] & { code: string }

export function shortGoods({ status, models }: Order): ShortItem[] {
  if (status !== 'new' && status !== 'packed') return []
  return models.flatMap(({ code, items }) =>
    items
      .filter(({ sent, in_stock }) => sent > in_stock)
      .map((item) => ({ ...item, code })),
  )
}

const shortTable: ListTable<ShortItem, never> = {
  label: messages.cutting.code,
  name: ({ code }) => code,
  columns: [
    colorColumn({ text: ({ color_name }) => color_name, isLong: true }),
    sizeColumn({ text: ({ size_name }) => size_name }),
    { id: 'ordered', label: texts.ordered, amount: ({ sent }) => sent },
    { id: 'in-stock', label: texts.inStock, amount: ({ in_stock }) => in_stock },
  ],
}

export function ShortGoods({ order }: { order: Order }) {
  const goods = shortGoods(order)
  if (goods.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.short}</h2>
      <p>{texts.shortHint.replace('{place}', order.location_name)}</p>
      <RecordTable label={texts.short} rows={goods} table={shortTable} />
    </section>
  )
}
