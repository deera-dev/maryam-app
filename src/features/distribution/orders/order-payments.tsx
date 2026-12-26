import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { type Order, voidPayment } from './order-requests'
import { OrderPaymentStatus } from './order-status'
import { RecordPayment } from './record-payment'

const texts = messages.order

export function OrderPayments({ order }: { order: Order }) {
  const client = useClient()
  const left = order.total_price - order.paid
  if (order.status === 'voided') return null
  return (
    <section className="flex flex-col items-stretch gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="title text-2xl">{texts.payment}</h2>
        <OrderPaymentStatus status={order.payment_status} />
      </div>
      {left > 0 ? (
        <>
          <p>{texts.left.replace('{amount}', formatRupiah(left))}</p>
          <RecordPayment order={order} />
        </>
      ) : null}
      {order.payments.length > 0 ? (
        <ul aria-label={texts.payment} className="panel overflow-hidden px-4">
          {order.payments.map((payment) => (
            <li
              key={payment.id}
              className="flex flex-col gap-2 border-b py-4 last:border-b-0"
            >
              <span className="font-bold text-lg">{formatRupiah(payment.amount)}</span>
              <span className="break-words text-muted-foreground">
                {joinFacts([
                  formatDay(payment.paid_on),
                  payment.cash_account_name,
                  payment.created_by_name,
                ])}
              </span>
              {payment.can_void ? (
                <VoidRecord
                  name={`void-payment-${payment.id}`}
                  title={texts.voidPayment}
                  body={texts.voidPaymentBody}
                  ownVoidUntil={payment.own_void_until}
                  change={(reason) => voidPayment(client, payment.id, reason)}
                />
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
