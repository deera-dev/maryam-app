import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { useRegions } from '@/shared/customers/use-regions'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { customerFileRows } from './customer-file'
import { listCustomers } from './customer-requests'
import { customerKeepers } from './customer-roles'
import { customerTable, describeChannels } from './customer-table'

const texts = messages.customer

export function CustomersPage() {
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <CustomerList />
    </RoleOnly>
  )
}

function CustomerList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const regions = useRegions()

  return (
    <ListScreen
      key={brand.id}
      screen="customers"
      icon="people"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        {
          id: 'channels' as const,
          label: texts.channel,
          options: toOptions(texts.channels),
        },
        { id: 'regions' as const, label: messages.reseller.region, options: regions },
        {
          id: 'unpaid' as const,
          label: messages.order.payment,
          options: [{ value: 'yes', label: messages.reseller.withUnpaid }],
        },
        statusFilter,
      ]}
      queryKey={['customers', 'list', brand.id]}
      loadPage={(page) => listCustomers(client, brand.id, page)}
      empty={texts.empty}
      table={customerTable}
      file={{ name: 'pembeli', toRows: customerFileRows }}
      action={
        holdsRole(brand, customerKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/customers/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/customers/$customerId"
          params={{ customerId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.name}
            detail={joinFacts([
              row.phone,
              describeChannels(row),
              row.total > 0 && formatRupiah(row.total),
              row.last_bought_on &&
                texts.lastOn.replace('{date}', formatDay(row.last_bought_on)),
              row.unpaid > 0 &&
                messages.reseller.owes.replace('{amount}', formatRupiah(row.unpaid)),
            ])}
            archived={row.archived_at !== null}
          />
        </Link>
      )}
    </ListScreen>
  )
}
