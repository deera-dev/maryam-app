import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { seesMoney, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { PurchaseDebt } from './purchase-debt'
import { type Purchase, voidPurchase } from './purchase-requests'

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

export function PurchaseContent({ purchase }: { purchase: Purchase }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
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
      {purchase.payment === 'credit' && !purchase.voided_at && seesMoney(brand) ? (
        <PurchaseDebt purchaseId={purchase.id} />
      ) : null}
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
      <RecordStamps record={purchase} />
      <Button asChild className="self-start">
        <Link to={next.to}>{next.label}</Link>
      </Button>
      {purchase.can_void ? (
        <VoidRecord
          name="void-purchase"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={purchase.own_void_until}
          change={(reason) => voidPurchase(client, purchase.id, reason)}
        />
      ) : null}
    </div>
  )
}
