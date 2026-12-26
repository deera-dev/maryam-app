import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { inUse } from '@/shared/records/use-choices'
import { ReceiveLink, ReceiveRow } from '@/shared/stock/receive-row'
import { useReceivingPlaces } from '@/shared/stock/receiving-places'
import { formatPieces } from '@/shared/stock/stock-lines'
import { locationKeepers, stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { type DeliveryRow, listDeliveries } from './delivery-requests'
import { DeliveryStatus } from './delivery-status'
import { deliveryTable } from './delivery-table'
import { describeRoute } from './describe-delivery'

const texts = messages.delivery

export function DeliveriesPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <DeliveryList />
    </RoleOnly>
  )
}

function DeliveryList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = inUse(useStockLocations().data)
  const places = useReceivingPlaces()

  const receive = ({ id, status, to_name, document_number }: DeliveryRow) =>
    status === 'sent' && places.includes(to_name) ? (
      <ReceiveLink
        name={document_number}
        page={{ to: '/deliveries/$deliveryId/receive', params: { deliveryId: id } }}
      />
    ) : null

  return (
    <ListScreen
      key={brand.id}
      screen="deliveries"
      icon="box"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'dates', label: messages.stockMovement.date, options: [], isDates: true },
        { id: 'from', label: texts.from, options: locations },
        { id: 'to', label: texts.to, options: locations },
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
      ]}
      queryKey={['stock', 'deliveries', brand.id]}
      loadPage={(page) => listDeliveries(client, brand.id, page)}
      empty={texts.empty}
      table={{ ...deliveryTable, action: receive }}
      action={
        holdsRole(brand, locationKeepers) ? (
          <Button asChild className="sm:self-start">
            <Link to="/deliveries/new">
              <Plus aria-hidden className="size-5" />
              {texts.send}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <ReceiveRow action={receive(row)}>
          <Link
            to="/deliveries/$deliveryId"
            params={{ deliveryId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={describeRoute(row)}
              detail={[
                row.document_number,
                formatPieces(row.quantity),
                formatDayAndTime(row.created_at),
                row.created_by_name,
              ]
                .filter(Boolean)
                .join(' · ')}
              badge={<DeliveryStatus status={row.status} />}
            />
          </Link>
        </ReceiveRow>
      )}
    </ListScreen>
  )
}
