import type { Database } from '@/lib/database.types'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import type { ResellerRow } from './reseller-requests'

const texts = messages.reseller

export const resellerTable: ListTable<
  ResellerRow,
  Database['public']['Enums']['reseller_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  detail: ({ region }) => region,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({ to: '/resellers/$resellerId', params: { resellerId: id } }),
  columns: [
    { id: 'phone', label: texts.phone, text: ({ phone }) => phone },
    {
      id: 'unpaid',
      label: messages.order.unpaidInTable,
      sort: 'unpaid',
      amount: ({ unpaid }) => unpaid,
    },
  ],
}
