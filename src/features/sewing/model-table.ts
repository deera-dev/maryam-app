import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { QuantitySort } from '@/shared/stock/movement-queries'
import type { ModelToSewRow } from './model-requests'

const texts = messages.sewing

export const modelTable: ListTable<ModelToSewRow, QuantitySort> = {
  label: messages.cutting.code,
  sort: 'code',
  name: ({ code }) => code,
  page: ({ id }) => ({ to: '/sewing/$modelId', params: { modelId: id } }),
  columns: [
    {
      id: 'cut-on',
      label: messages.cutting.date,
      sort: 'newest',
      text: ({ cut_on }) => formatDay(cut_on),
    },
    { id: 'pieces', label: texts.cut, amount: ({ pieces }) => pieces },
    {
      id: 'uncarded',
      label: texts.notCarded,
      sort: 'quantity',
      amount: ({ uncarded }) => uncarded,
    },
    { id: 'at-sewers', label: texts.withSewers, amount: ({ at_sewers }) => at_sewers },
    { id: 'handed-in', label: texts.back, amount: ({ handed_in }) => handed_in },
  ],
}
