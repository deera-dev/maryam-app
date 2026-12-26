import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'
import { listOrders } from '../orders/order-requests'
import { OrderListRow } from '../orders/order-row'
import { orderTable } from '../orders/order-table'
import { useOrderFilters } from '../orders/use-order-filters'

const texts = messages.order

export function ResellerOrders({ resellerId }: { resellerId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useOrderFilters().filter(({ id }) => id !== 'kinds' && id !== 'regions')

  return (
    <RecordRows
      label={texts.title}
      searchLabel={texts.searchOwn}
      sorts={texts.sorts}
      filters={filters}
      empty={texts.empty}
      queryKey={['sales_orders', 'of-reseller', resellerId]}
      loadPage={(page) =>
        listOrders(
          client,
          brand.id,
          { ...page, chosen: { ...page.chosen, kinds: [], regions: [] } },
          { only_reseller_id: resellerId },
        )
      }
      table={orderTable}
    >
      {(order) => <OrderListRow order={order} />}
    </RecordRows>
  )
}
