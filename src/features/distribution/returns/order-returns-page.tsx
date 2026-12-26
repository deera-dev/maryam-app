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
import { orderReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { StatusBadge } from '@/shared/ui/status-badge'
import { listOrderReturns } from './order-return-requests'
import { orderReturnTable } from './order-return-table'

const texts = messages.orderReturn

export function OrderReturnsPage() {
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <OrderReturnList />
    </RoleOnly>
  )
}

function OrderReturnList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()

  return (
    <ListScreen
      key={brand.id}
      screen="order-returns"
      icon="history"
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.sale.sorts}
      filters={[
        {
          id: 'dates',
          label: messages.stockMovement.date,
          options: [],
          isDates: true,
        },
        {
          id: 'kinds',
          label: messages.order.kind,
          options: toOptions(messages.order.kinds),
        },
        {
          id: 'places',
          label: texts.location,
          options: (locations.data ?? []).map(({ id, name }) => ({
            value: id,
            label: name,
          })),
        },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(messages.transactionStatus),
        },
      ]}
      queryKey={['sales_orders', 'returns', brand.id]}
      loadPage={(page) => listOrderReturns(client, brand.id, page)}
      empty={texts.empty}
      table={orderReturnTable}
    >
      {(row) => (
        <Link
          to="/orders/returns/$returnId"
          params={{ returnId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.customer_name}
            detail={joinFacts([
              row.document_number,
              messages.salesReturn.ofSale.replace('{number}', row.order_number),
              formatPieces(row.pieces),
              formatRupiah(row.total),
              formatDayAndTime(row.created_at),
              row.reason,
            ])}
            badge={row.voided_at ? <StatusBadge status="voided" /> : undefined}
          />
        </Link>
      )}
    </ListScreen>
  )
}
