import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { type DebtPayment, voidPayment } from './payment-requests'

const texts = messages.debt

type Item = DebtPayment['items'][number]

function PaidItem({ item, isVoided }: { item: Item; isVoided: boolean }) {
  const left = item.remaining > 0 ? texts.left : texts.settledNow
  return (
    <li className="flex flex-col items-start gap-1 border-b py-3 last:border-b-0">
      {item.purchase_id ? (
        <Button asChild variant="link" size="inline">
          <Link to="/purchases/$purchaseId" params={{ purchaseId: item.purchase_id }}>
            {item.document_number}
          </Link>
        </Button>
      ) : (
        <span className="font-semibold">{item.document_number}</span>
      )}
      <span className="font-bold">{formatRupiah(item.amount)}</span>
      {isVoided ? null : (
        <span className="text-muted-foreground">
          {left.replace('{amount}', formatRupiah(item.remaining))}
        </span>
      )}
    </li>
  )
}

export function PaymentContent({ payment }: { payment: DebtPayment }) {
  const client = useClient()
  const facts = [
    [messages.supplier.title, payment.supplier_name],
    [messages.cashEntry.from, payment.cash_account_name],
    [texts.paidOn, formatDay(payment.paid_on)],
    [messages.purchase.noteShort, payment.note],
  ].filter(([, value]) => value)
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <TotalPanel label={texts.amount} total={formatRupiah(payment.amount)} />
      <dl className="panel flex flex-col gap-3 p-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label={texts.debts} className="panel px-4">
        {payment.items.map((item) => (
          <PaidItem key={item.id} item={item} isVoided={Boolean(payment.voided_at)} />
        ))}
      </ul>
      <RecordStamps record={payment} />
      {payment.can_void ? (
        <VoidRecord
          name="void-debt-payment"
          title={messages.cashEntry.void}
          body={texts.voidBody}
          ownVoidUntil={payment.own_void_until}
          change={(reason) => voidPayment(client, payment.id, reason)}
        />
      ) : null}
    </div>
  )
}
