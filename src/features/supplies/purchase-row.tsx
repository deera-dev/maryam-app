import { Link } from '@tanstack/react-router'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { formatSupply } from '@/shared/supplies/supply-names'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { SupplyPurchase } from './buy-requests'

export function PurchaseRow({ purchase }: { purchase: SupplyPurchase }) {
  const facts = [
    purchase.document_number,
    purchase.supplier_name,
    formatDay(purchase.purchased_on),
    purchase.payment === 'credit' ? messages.purchase.payments.credit : null,
    purchase.total_price === null ? null : formatRupiah(purchase.total_price),
  ]
  return (
    <Link
      to="/purchases/$purchaseId"
      params={{ purchaseId: purchase.purchase_id }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg">{purchase.supply_name}</span>
        <span className="font-semibold">
          {formatSupply(purchase.quantity, purchase.unit)}
        </span>
        <span className="break-words text-muted-foreground">
          {facts.filter(Boolean).join(' · ')}
        </span>
      </span>
      {purchase.voided_at ? <StatusBadge status="voided" /> : null}
    </Link>
  )
}
