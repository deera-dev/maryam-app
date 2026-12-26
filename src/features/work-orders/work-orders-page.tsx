import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { cuttingRecorders, workOrderReaders } from '@/shared/product-models/model-roles'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { useOrderFilters } from './use-order-filters'
import { listWorkOrders } from './work-order-requests'
import { WorkOrderStatus } from './work-order-status'
import { workOrderTable } from './work-order-table'

const texts = messages.workOrder

export function WorkOrdersPage() {
  return (
    <RoleOnly title={texts.title} roles={workOrderReaders}>
      <WorkOrderList />
    </RoleOnly>
  )
}

function WorkOrderList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useOrderFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="work-orders"
      icon="scissors"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['work_orders', brand.id]}
      loadPage={(page) => listWorkOrders(client, brand.id, page)}
      empty={texts.empty}
      table={workOrderTable}
      action={
        holdsRole(brand, cuttingRecorders) ? (
          <Button asChild className="sm:self-start">
            <Link to="/cutting/orders/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/cutting/orders/$orderId"
          params={{ orderId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={row.code}
            detail={joinFacts([
              row.main_fabric_name,
              row.cutter_name,
              row.pattern_code,
              formatDay(row.ordered_on),
              row.is_changed && texts.samples.changed,
            ])}
            badge={<WorkOrderStatus status={row.status} />}
          />
        </Link>
      )}
    </ListScreen>
  )
}
