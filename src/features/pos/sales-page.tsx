import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { listSales } from './sale-requests'
import { saleReaders, saleStaff } from './sale-roles'
import { SaleStatus } from './sale-status'
import { nameSale, saleTable } from './sale-table'
import { useSaleFilters } from './use-sale-filters'

const texts = messages.sale

export function SalesPage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <SaleList />
    </RoleOnly>
  )
}

function SaleList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useSaleFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="sales"
      icon="receipt"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        ...filters,
        { id: 'methods', label: texts.payment, options: toOptions(texts.methods) },
        {
          id: 'kinds',
          label: messages.selling.unit,
          options: toOptions(messages.selling.kinds),
        },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
      ]}
      queryKey={['sales', 'list', brand.id]}
      loadPage={(page) => listSales(client, brand.id, page)}
      empty={texts.empty}
      table={saleTable}
      action={
        holdsRole(brand, saleStaff) ? (
          <Button asChild className="sm:self-start">
            <Link to="/sales/new">
              <Plus aria-hidden className="size-5" />
              {texts.sell}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link to="/sales/$saleId" params={{ saleId: row.id }} className={rowClasses}>
          <RecordRow
            name={formatRupiah(row.total)}
            detail={joinFacts([
              row.customer_name && nameSale(row),
              row.document_number,
              formatPieces(row.pieces),
              texts.methods[row.payment_method],
              row.location_name,
              formatDayAndTime(row.created_at),
              row.created_by_name,
            ])}
            badge={row.status === 'paid' ? undefined : <SaleStatus status={row.status} />}
          />
        </Link>
      )}
    </ListScreen>
  )
}
