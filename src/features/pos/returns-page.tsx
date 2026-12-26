import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { formatPieces } from '@/shared/stock/stock-lines'
import { StatusBadge } from '@/shared/ui/status-badge'
import { listReturns } from './return-requests'
import { returnTable } from './return-table'
import { saleReaders } from './sale-roles'
import { useSaleFilters } from './use-sale-filters'

const texts = messages.salesReturn

export function ReturnsPage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <ReturnList />
    </RoleOnly>
  )
}

function ReturnList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useSaleFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="returns"
      icon="history"
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.sale.sorts}
      filters={[
        ...filters,
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(messages.transactionStatus),
        },
      ]}
      queryKey={['sales', 'returns', brand.id]}
      loadPage={(page) => listReturns(client, brand.id, page)}
      empty={texts.empty}
      table={returnTable}
    >
      {(row) => (
        <Link
          to="/sales/returns/$returnId"
          params={{ returnId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={formatRupiah(row.total)}
            detail={joinFacts([
              row.customer_name,
              row.document_number,
              texts.ofSale.replace('{number}', row.sale_number),
              formatPieces(row.pieces),
              row.location_name,
              formatDayAndTime(row.created_at),
              row.created_by_name,
            ])}
            badge={row.voided_at ? <StatusBadge status="voided" /> : undefined}
          />
        </Link>
      )}
    </ListScreen>
  )
}
