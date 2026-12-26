import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PrintLabel } from '@/shared/print/label/print-label'
import { cutReaders, cuttingRecorders } from '@/shared/product-models/model-roles'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import type { WorkOrder } from '@/shared/work-orders/work-order-queries'
import { voidWorkOrder } from './work-order-requests'

const texts = messages.workOrder
const namesOf = (named: { name: string }[]) => named.map(({ name }) => name).join(', ')

export function WorkOrderContent({ order }: { order: WorkOrder }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const params = { orderId: order.id }
  const isRecorder = holdsRole(brand, cuttingRecorders)
  const canChange = isRecorder && order.status === 'uncut'

  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <div className="flex flex-wrap gap-3">
        {canChange ? (
          <Button asChild>
            <Link to="/cutting/orders/$orderId/cut" params={params}>
              {texts.cut}
            </Link>
          </Button>
        ) : null}
        {order.product_model_id && holdsRole(brand, cutReaders) ? (
          <Button asChild>
            <Link to="/products/$modelId" params={{ modelId: order.product_model_id }}>
              {texts.openCut}
            </Link>
          </Button>
        ) : null}
        {order.status === 'voided' ? null : (
          <>
            <Button asChild variant="outline">
              <Link to="/print/work-orders/$orderId" params={params}>
                {texts.print}
              </Link>
            </Button>
            <PrintLabel code={order.code} sizes={order.sizes.map(({ name }) => name)} />
          </>
        )}
      </div>
      <OrderFacts order={order} />
      <RecordStamps record={order} />
      {isRecorder ? (
        <div className="flex flex-wrap items-start gap-3">
          {canChange ? (
            <Button asChild variant="outline">
              <Link to="/cutting/orders/$orderId/edit" params={params}>
                {texts.edit}
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link to="/cutting/orders/new" search={{ like: order.id }}>
              {texts.addLike}
            </Link>
          </Button>
          {canChange ? (
            <VoidRecord
              name="void-work-order"
              title={texts.void}
              body={texts.voidBody}
              ownVoidUntil={null}
              change={(reason) => voidWorkOrder(client, order.id, reason)}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function OrderFacts({ order }: { order: WorkOrder }) {
  const facts = [
    [
      order.change_note ? texts.samples.changed : texts.sample,
      order.change_note ?? texts.samples.same,
    ],
    [messages.size.title, namesOf(order.sizes)],
    [texts.pattern, order.pattern_code],
    [texts.combination, namesOf(order.combinations)],
    [texts.note, order.note],
    [texts.date, formatDay(order.ordered_on)],
  ].filter(([, value]) => value)

  return (
    <div className="panel flex items-start gap-4 p-4">
      <ProductPhoto
        code={order.photo_path ? texts.photo : texts.noPhoto}
        path={order.photo_path}
        width="large"
        className="aspect-3/4 w-32 shrink-0 rounded-control sm:w-48"
        imageClassName="object-contain object-center"
      />
      <dl className="flex min-w-0 flex-1 flex-col gap-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="whitespace-pre-line break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
