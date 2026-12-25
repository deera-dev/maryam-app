import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { describeMaker } from '../maker-field'
import { DecisionBadge, DeductionActions } from './deduction-actions'
import type { Deduction } from './inspection-requests'

const texts = messages.deduction

export const deductionTable: ListTable<
  Deduction,
  Database['public']['Enums']['amount_sort']
> = {
  label: messages.worker.title,
  sort: 'name',
  name: ({ worker_code, worker_name }) => describeMaker(worker_code, worker_name) ?? '',
  detail: ({ card_number, model_code, size_name }) =>
    `${card_number} · ${model_code} ${size_name}`,
  badge: ({ decision }) => <DecisionBadge decision={decision} />,
  page: ({ sewing_card_id }) => ({
    to: '/sewing-cards/$cardId',
    params: { cardId: sewing_card_id },
  }),
  action: (deduction) => <DeductionActions deduction={deduction} />,
  columns: [
    {
      id: 'cause',
      label: texts.cause,
      text: ({ reasons }) => reasons,
      hasOwnLine: true,
    },
    {
      id: 'day',
      label: messages.inspection.day,
      sort: 'newest',
      text: ({ inspected_on }) => formatDay(inspected_on),
    },
    {
      id: 'quantity',
      label: messages.sewingCard.pieces,
      amount: ({ quantity }) => quantity,
    },
    {
      id: 'amount',
      label: texts.amountInTable,
      sort: 'amount',
      amount: ({ amount }) => amount,
    },
  ],
}
