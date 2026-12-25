import type { Database } from '@/lib/database.types'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'
import type { SupplierRow } from './supplier-requests'

const texts = messages.supplier

export const supplierTable: ListTable<
  SupplierRow,
  Database['public']['Enums']['supplier_sort']
> = {
  label: texts.title,
  sort: 'name',
  name: ({ name }) => name,
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({ to: '/suppliers/$supplierId', params: { supplierId: id } }),
  columns: [
    { id: 'phone', label: texts.phone, text: ({ phone }) => phone },
    { id: 'debt', label: texts.debtAmount, sort: 'debt', amount: ({ debt }) => debt },
  ],
}
