import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { PayWithCredit } from './order-actions'
import { voidPayment } from './order-money'
import type { Order, OrderPayment } from './order-requests'
import { OrderPaymentStatus } from './order-status'
import { RecordPayment } from './record-payment'

const texts = messages.order

function describePayment({ amount, credit_order_number: other }: OrderPayment) {
  if (other) {
    return (amount < 0 ? texts.creditUsed : texts.creditFrom).replace('{number}', other)
  }
  return amount < 0 ? texts.moneyBack : null
}

export function OrderPayments({ order }: { order: Order }) {
  if (order.status === 'voided') return null
  const left = order.total_price - order.paid
  return (
    <section className="flex flex-col items-stretch gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="title text-2xl">{texts.payment}</h2>
        <OrderPaymentStatus status={order.payment_status} />
      </div>
      {left === 0 ? null : (
        <>
          <p>
            {(left > 0 ? texts.left : texts.overpaid).replace(
              '{amount}',
              formatRupiah(Math.abs(left)),
            )}
          </p>
          {left > 0 && order.credit > 0 ? <PayWithCredit order={order} /> : null}
          <RecordPayment order={order} />
        </>
      )}
      {order.payments.length > 0 ? (
        <ul aria-label={texts.payment} className="panel overflow-hidden px-4">
          {order.payments.map((payment) => (
            <PaymentRow key={payment.id} payment={payment} />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

function PaymentRow({ payment }: { payment: OrderPayment }) {
  const client = useClient()
  const isBack = payment.amount < 0
  return (
    <li className="flex flex-col gap-2 border-b py-4 last:border-b-0">
      <span className="font-bold text-lg">{formatRupiah(payment.amount)}</span>
      <span className="break-words text-muted-foreground">
        {joinFacts([
          describePayment(payment),
          formatDay(payment.paid_on),
          payment.cash_account_name,
          payment.created_by_name,
        ])}
      </span>
      {payment.can_void ? (
        <VoidRecord
          name={`void-payment-${payment.id}`}
          title={isBack ? texts.voidMoneyBack : texts.voidPayment}
          body={
            payment.credit_order_number
              ? texts.voidCreditBody
              : isBack
                ? texts.voidMoneyBackBody
                : texts.voidPaymentBody
          }
          ownVoidUntil={payment.own_void_until}
          change={(reason) => voidPayment(client, payment.id, reason)}
        />
      ) : null}
    </li>
  )
}
