import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'

const texts = messages.sale

export type SoldGood = {
  id: string
  code: string
  colors: string
  size: string
  worth: number
  amount: string
  fact?: string
}

const goodsTable: ListTable<SoldGood, never> = {
  label: messages.cutting.code,
  name: ({ code }) => code,
  columns: [
    {
      id: 'pieces',
      label: texts.counted,
      text: ({ amount }) => amount,
      hasOwnLine: true,
    },
    colorColumn({ text: ({ colors }) => colors, isLong: true }),
    { id: 'fact', label: texts.about, text: ({ fact }) => fact, hasOwnLine: true },
    sizeColumn({ text: ({ size }) => size }),
    { id: 'worth', label: texts.worthInTable, amount: ({ worth }) => worth },
  ],
}

export function GoodsTable({ goods }: { goods: SoldGood[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{texts.goods}</h2>
      <RecordTable label={texts.goods} rows={goods} table={goodsTable} />
    </section>
  )
}
