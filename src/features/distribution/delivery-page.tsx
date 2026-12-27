import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDayAndTime } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { ScreenHeader } from '@/shared/screen-header'
import { formatPieces } from '@/shared/stock/stock-lines'
import { stockReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { DeliveredModels } from './delivered-models'
import { DeliveryDifferences } from './delivery-differences'
import { deliveryHistory } from './delivery-history'
import { type Delivery, undoReceipt, voidDelivery } from './delivery-requests'
import { DeliveryStatus } from './delivery-status'
import { describeRoute } from './describe-delivery'
import { DeliveriesLink, OpenedDelivery } from './opened-delivery'

const texts = messages.delivery

export function DeliveryPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <OpenedDelivery>
        {(delivery) => (
          <section className="flex flex-col gap-4 pb-6">
            <ScreenHeader
              title={delivery.document_number}
              isRecord
              back={<DeliveriesLink />}
            >
              <p>{describeRoute(delivery)}</p>
              <DeliveryStatus status={delivery.status} />
            </ScreenHeader>
            <Tabs
              tabs={[
                {
                  id: 'content',
                  label: messages.settings.content,
                  content: <DeliveryContent delivery={delivery} />,
                },
                {
                  id: 'history',
                  label: messages.history.title,
                  content: (
                    <RecordHistory
                      table="delivery_notes"
                      recordId={delivery.id}
                      tables={deliveryHistory}
                    />
                  ),
                },
              ]}
            />
          </section>
        )}
      </OpenedDelivery>
    </RoleOnly>
  )
}

function DeliveryContent({ delivery }: { delivery: Delivery }) {
  const client = useClient()
  const params = { deliveryId: delivery.id }
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <p className="title text-2xl">{formatPieces(delivery.quantity)}</p>
      {delivery.can_receive ? (
        <Button asChild className="self-start">
          <Link to="/deliveries/$deliveryId/receive" params={params}>
            {texts.receive}
          </Link>
        </Button>
      ) : null}
      <DeliveryDifferences delivery={delivery} />
      <DeliveredModels models={delivery.models} />
      {delivery.note ? <p className="break-words">{delivery.note}</p> : null}
      <div className="flex flex-col gap-1">
        <RecordStamps record={delivery} />
        {delivery.received_at ? (
          <p className="text-muted-foreground">
            {texts.receivedBy
              .replace('{name}', delivery.received_by_name ?? messages.history.system)
              .replace('{time}', formatDayAndTime(delivery.received_at))}
          </p>
        ) : null}
      </div>
      {delivery.status === 'voided' ? null : (
        <Button asChild variant="outline" className="self-start">
          <Link to="/print/deliveries/$deliveryId" params={params}>
            {texts.print}
          </Link>
        </Button>
      )}
      {delivery.can_undo_receipt ? (
        <VoidRecord
          name="undo-receipt"
          title={texts.undo}
          body={texts.undoBody}
          ownVoidUntil={delivery.own_undo_until}
          change={(reason) => undoReceipt(client, delivery.id, reason)}
        />
      ) : null}
      {delivery.can_void ? (
        <VoidRecord
          name="void-delivery"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={delivery.own_void_until}
          change={(reason) => voidDelivery(client, delivery.id, reason)}
        />
      ) : null}
    </div>
  )
}
