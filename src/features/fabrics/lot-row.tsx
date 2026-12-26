import { Link } from '@tanstack/react-router'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { describeFabricPrice } from '@/shared/fabrics/fabric-price'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { describeSource } from '@/shared/purchases/purchase-columns'
import { rowClasses } from '@/shared/records/record-row'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { FabricLot } from './receive-requests'

export function LotRow({ lot }: { lot: FabricLot }) {
  const facts = [
    lot.supplier_name,
    formatDay(lot.purchased_on),
    describeSource(lot),
    describeFabricPrice(
      {
        lowest_price: lot.price_per_unit,
        highest_price: lot.price_per_unit,
        is_unpriced: false,
      },
      lot.unit,
    ),
    lot.total_price === null ? null : formatRupiah(lot.total_price),
  ]
  return (
    <Link
      to="/purchases/$purchaseId"
      params={{ purchaseId: lot.purchase_id }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg">
          {lot.fabric_name} · {lot.colorway_name}
        </span>
        <span className="break-words font-semibold">
          {formatQuantity(lot.quantity, lot.unit)}
          {lot.voided_at === null && lot.remaining !== lot.quantity
            ? `, ${messages.fabricLot.left.replace('{amount}', formatQuantity(lot.remaining, lot.unit))}`
            : null}
        </span>
        <span className="break-words text-muted-foreground">
          {[lot.code, ...facts].filter(Boolean).join(' · ')}
        </span>
      </span>
      {lot.voided_at ? <StatusBadge status="voided" /> : null}
    </Link>
  )
}
