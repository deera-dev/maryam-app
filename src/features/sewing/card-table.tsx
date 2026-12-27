import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { colorColumn, listAmounts, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { CardRow } from './card-requests'
import { CardStatusBadge } from './card-status'
import { describeMaker } from './maker-field'

const texts = messages.sewingCard

export const cardTable: ListTable<
  CardRow,
  Database['public']['Enums']['sewing_card_sort']
> = {
  label: messages.cutting.code,
  sort: 'model',
  name: ({ model_code }) => model_code,
  detail: ({ number }) => number,
  badge: ({ status, is_inspected }) => (
    <CardStatusBadge status={status} isInspected={is_inspected} />
  ),
  page: ({ id }) => ({ to: '/sewing-cards/$cardId', params: { cardId: id } }),
  columns: [
    colorColumn({ text: ({ colors }) => listAmounts(colors), isLong: true }),
    sizeColumn({ text: ({ size_name }) => size_name, sort: 'size' }),
    {
      id: 'maker',
      label: texts.maker,
      text: ({ maker_code, maker_name }) => describeMaker(maker_code, maker_name),
      hasOwnLine: true,
    },
    {
      id: 'taken',
      label: texts.takenOn,
      sort: 'newest',
      text: ({ taken_on }) => formatDay(taken_on),
      isNamed: true,
    },
    {
      id: 'handed-in',
      label: texts.handedInOn,
      sort: 'last_handed_in',
      text: ({ handed_in_on }) => handed_in_on && formatDay(handed_in_on),
      isNamed: true,
    },
    { id: 'quantity', label: texts.pieces, amount: ({ quantity }) => quantity },
    { id: 'days', label: texts.daysAtMaker, amount: ({ days_out }) => days_out },
  ],
}
