import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import type { CustomerRow } from './customer-requests'

const texts = messages.customer

export const describeChannels = ({ channels, regions }: CustomerRow) =>
  joinFacts([...channels.map((channel) => texts.channels[channel]), regions.join(', ')])

export const customerTable: ListTable<
  CustomerRow,
  Database['public']['Enums']['customer_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  detail: describeChannels,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({ to: '/customers/$customerId', params: { customerId: id } }),
  columns: [
    { id: 'phone', label: texts.phone, text: ({ phone }) => phone },
    {
      id: 'last',
      label: texts.lastBought,
      sort: 'last_bought',
      text: ({ last_bought_on }) => last_bought_on && formatDay(last_bought_on),
    },
    { id: 'purchases', label: texts.purchases, amount: ({ purchases }) => purchases },
    {
      id: 'total',
      label: texts.totalInTable,
      sort: 'total',
      amount: ({ total }) => total,
    },
    {
      id: 'unpaid',
      label: messages.order.unpaidInTable,
      sort: 'unpaid',
      amount: ({ unpaid }) => unpaid,
    },
  ],
}
