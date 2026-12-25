import type { Database } from '@/lib/database.types'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import type { CashAccountRow } from './cash-account-requests'

const texts = messages.cashAccount

export const cashAccountTable: ListTable<
  CashAccountRow,
  Database['public']['Enums']['cash_account_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({
    to: '/settings/cash-accounts/$cashAccountId',
    params: { cashAccountId: id },
  }),
  columns: [
    { id: 'kind', label: texts.kind, text: ({ kind }) => texts.kinds[kind] },
    { id: 'store', label: texts.store, text: ({ location_name }) => location_name },
    { id: 'balance', label: texts.balanceInTable, amount: ({ balance }) => balance },
  ],
}
