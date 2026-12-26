import type { Database } from '@/lib/database.types'
import { formatDay, formatNumber } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { FinishingModelRow } from './model-requests'
import { StageBadge } from './stage-badge'

const texts = messages.finishing

function amountOf(text: string, amount: number) {
  return amount > 0 && text.replace('{amount}', formatNumber(amount))
}

export function describeModel(model: FinishingModelRow) {
  return joinFacts([
    model.main_fabric_name,
    amountOf(texts.left, model.remaining),
    amountOf(texts.inRepair, model.in_repair),
    amountOf(texts.onItsWay, model.on_its_way),
    amountOf(texts.received, model.received),
  ])
}

export function nameOfModel({ code, period_label }: FinishingModelRow) {
  return joinFacts([code, period_label])
}

export const modelTable: ListTable<
  FinishingModelRow,
  Database['public']['Enums']['quantity_sort']
> = {
  label: messages.cutting.code,
  sort: 'code',
  name: nameOfModel,
  badge: ({ stage }) => <StageBadge stage={stage} />,
  page: ({ id }) => ({ to: '/finishing/$modelId', params: { modelId: id } }),
  columns: [
    {
      id: 'arrived-on',
      label: texts.arrivedOn,
      sort: 'newest',
      text: ({ last_arrived_on }) => formatDay(last_arrived_on),
    },
    { id: 'arrived', label: texts.counts.arrived, amount: ({ arrived }) => arrived },
    {
      id: 'remaining',
      label: texts.counts.remaining,
      sort: 'quantity',
      amount: ({ remaining }) => remaining,
    },
    { id: 'repair', label: texts.counts.in_repair, amount: ({ in_repair }) => in_repair },
    { id: 'rejected', label: texts.counts.rejected, amount: ({ rejected }) => rejected },
    { id: 'received', label: texts.counts.received, amount: ({ received }) => received },
  ],
}
