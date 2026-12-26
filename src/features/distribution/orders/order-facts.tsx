import { formatDay, formatDayAndTime } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import type { Order } from './order-requests'

const texts = messages.order

export function OrderFacts({ order }: { order: Order }) {
  const facts = [
    [texts.phone, order.phone],
    [texts.address, order.address],
    [texts.from, order.location_name],
    [texts.date, formatDay(order.ordered_on)],
    [messages.delivery.title, order.delivery_number],
    [texts.shipping, joinFacts([order.courier, order.tracking_number])],
    [messages.purchase.noteShort, order.note],
  ].filter(([, value]) => value)
  return (
    <dl className="panel flex flex-col gap-3 p-4">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="whitespace-pre-line break-words font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function OrderStamps({ order }: { order: Order }) {
  const steps = [
    [texts.packedBy, order.packed_by_name, order.packed_at],
    [texts.sentBy, order.sent_by_name, order.sent_at],
    [messages.delivery.receivedBy, order.received_by_name, order.received_at],
  ] as const
  return (
    <div className="flex flex-col gap-1">
      <RecordStamps record={order} />
      {steps.map(([text, name, time]) =>
        time ? (
          <p key={text} className="text-muted-foreground">
            {text
              .replace('{name}', name ?? messages.history.system)
              .replace('{time}', formatDayAndTime(time))}
          </p>
        ) : null,
      )}
    </div>
  )
}
