import { Link } from '@tanstack/react-router'
import { formatDay, formatDayAndTime, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import type { Purchase } from './purchase-requests'
import { VoidPurchase } from './void-purchase'

const texts = messages.purchase
const units: Record<string, string> = {
  ...messages.fabric.units,
  ...messages.supply.units,
}
const nextPurchase = {
  fabric: { to: '/fabrics/receive', label: messages.receiveFabric.again },
  supply: { to: '/supplies/buy', label: messages.buySupply.again },
} as const

function unitOf({ unit }: Purchase['lines'][number]) {
  return (units[unit] ?? '').toLowerCase()
}

function describePayment(purchase: Purchase) {
  return purchase.payment === 'cash'
    ? texts.paidFrom.replace('{account}', purchase.cash_account_name ?? '')
    : texts.owedUntil.replace('{date}', formatDay(purchase.due_date ?? ''))
}

function stamp(text: string, name: string | null, time: string) {
  return text
    .replace('{name}', name ?? messages.history.system)
    .replace('{time}', formatDayAndTime(time))
}

export function PurchaseContent({ purchase }: { purchase: Purchase }) {
  const facts = [
    [texts.supplier, purchase.supplier_name],
    [texts.date, formatDay(purchase.purchased_on)],
    [texts.payment, describePayment(purchase)],
    [texts.noteShort, purchase.note],
  ].filter(([, value]) => value)

  const next = nextPurchase[purchase.kind]
  return (
    <div className="flex max-w-xl flex-col gap-6">
      {purchase.total_price === null ? null : (
        <TotalPanel label={texts.total} total={formatRupiah(purchase.total_price)} />
      )}
      <dl className="panel flex flex-col gap-3 p-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label={texts.items} className="panel px-4">
        {purchase.lines.map((line) => (
          <li key={line.id} className="flex flex-col gap-1 border-b py-3 last:border-b-0">
            <span className="break-words font-bold">
              {[line.name, line.detail].filter(Boolean).join(' · ')}
            </span>
            <span className="font-semibold">
              {`${formatNumber(line.quantity)} ${unitOf(line)}`}
            </span>
            <span className="break-words text-muted-foreground">
              {[
                line.code,
                line.total_price === null ? null : formatRupiah(line.total_price),
                line.unit_price === null
                  ? null
                  : texts.unitPrice
                      .replace('{price}', formatRupiah(line.unit_price))
                      .replace('{unit}', unitOf(line)),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 text-muted-foreground">
        <p>{stamp(texts.recordedBy, purchase.created_by_name, purchase.created_at)}</p>
        {purchase.voided_at ? (
          <p>
            {stamp(texts.voidedBy, purchase.voided_by_name, purchase.voided_at)}
            {'. '}
            {messages.history.reason.replace('{reason}', purchase.void_reason ?? '')}
          </p>
        ) : null}
      </div>
      <Button asChild className="self-start">
        <Link to={next.to}>{next.label}</Link>
      </Button>
      <VoidPurchase purchase={purchase} />
    </div>
  )
}
