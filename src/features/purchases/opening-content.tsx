import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { PurchaseLines } from './purchase-lines'
import { type Purchase, voidPurchase } from './purchase-requests'

const texts = messages.openingMaterial
const nextOpening = {
  fabric: { to: '/fabrics/openings/new', roles: fabricEditors },
  supply: { to: '/supplies/openings/new', roles: [] },
} as const

export function OpeningContent({ purchase }: { purchase: Purchase }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const next = nextOpening[purchase.kind]
  const unpriced = purchase.lines.filter(({ is_unpriced }) => is_unpriced).length
  const facts = [
    [texts.day, formatDay(purchase.purchased_on)],
    [messages.purchase.noteShort, purchase.note],
  ].filter(([, value]) => value)

  return (
    <div className="flex max-w-xl flex-col gap-6">
      {purchase.total_price === null ? null : (
        <TotalPanel
          label={unpriced > 0 ? texts.knownValue : texts.value}
          total={formatRupiah(purchase.total_price)}
        />
      )}
      {unpriced > 0 && !purchase.voided_at ? (
        <div className="flex flex-col items-start gap-3">
          <p className="font-semibold">
            {texts.unpricedLeft.replace('{amount}', String(unpriced))}
          </p>
          {purchase.can_price ? (
            <Button asChild>
              <Link
                to="/purchases/$purchaseId/prices"
                params={{ purchaseId: purchase.id }}
              >
                {texts.fillPrices}
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}
      <dl className="panel flex flex-col gap-3 p-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <PurchaseLines purchase={purchase} label={texts.items} />
      <RecordStamps record={purchase} />
      {holdsRole(brand, [...next.roles]) ? (
        <Button asChild variant="outline" className="self-start">
          <Link to={next.to}>{texts.again}</Link>
        </Button>
      ) : null}
      {purchase.can_correct ? (
        <Button asChild variant="outline" className="self-start">
          <Link to="/purchases/$purchaseId/correct" params={{ purchaseId: purchase.id }}>
            {messages.purchaseCorrection.open.opening}
          </Link>
        </Button>
      ) : null}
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
