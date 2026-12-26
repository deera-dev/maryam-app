import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { orderReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { orderFileRows } from './order-file'
import { listOrders } from './order-requests'
import { orderKeepers } from './order-roles'
import { OrderListRow } from './order-row'
import { orderTable } from './order-table'
import { useOrderFilters } from './use-order-filters'

const texts = messages.order

export function OrdersPage() {
  return (
    <RoleOnly title={texts.title} roles={orderReaders}>
      <OrderList />
    </RoleOnly>
  )
}

function OrderList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useOrderFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="orders"
      icon="basket"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['sales_orders', brand.id]}
      loadPage={(page) => listOrders(client, brand.id, page)}
      empty={texts.empty}
      table={orderTable}
      file={{ name: 'pesanan', toRows: orderFileRows }}
      action={
        holdsRole(brand, orderKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/orders/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(order) => <OrderListRow order={order} />}
    </ListScreen>
  )
}
