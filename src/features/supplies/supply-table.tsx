import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import { LevelBadge } from '@/shared/supplies/supply-names'
import type { SupplyRow } from '@/shared/supplies/supply-queries'

const texts = messages.supply
const unitOf = ({ unit }: SupplyRow) => texts.units[unit].toLowerCase()

export const supplyTable: ListTable<
  SupplyRow,
  Database['public']['Enums']['supply_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  detail: ({ code, type_name }) => joinFacts([code, type_name]),
  badge: ({ archived_at, level }) =>
    archived_at ? (
      <ArchivedBadge />
    ) : level === 'enough' ? null : (
      <LevelBadge level={level} />
    ),
  page: ({ id }) => ({ to: '/supplies/$supplyId', params: { supplyId: id } }),
  columns: [
    {
      id: 'remaining',
      label: texts.stock,
      sort: 'least_stock',
      amount: ({ remaining }) => remaining,
      unit: unitOf,
    },
    {
      id: 'minimum',
      label: texts.minimumShort,
      amount: ({ minimum_quantity }) => minimum_quantity,
    },
    { id: 'price', label: texts.lastPrice, amount: ({ last_price }) => last_price },
    {
      id: 'purchased',
      label: texts.lastPurchase,
      text: ({ last_purchased_on }) => last_purchased_on && formatDay(last_purchased_on),
      isNamed: true,
    },
  ],
}
