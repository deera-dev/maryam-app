import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { formatPieces } from '@/shared/stock/stock-lines'
import { listPurchases, type PurchaseRow } from './customer-requests'
import { saleReaders } from './customer-roles'
import { PurchaseStatus, purchasePage, purchaseTable } from './purchase-table'

const texts = messages.customer
const filters = [
  { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.purchaseKinds) },
  {
    id: 'unpaid' as const,
    label: messages.order.payment,
    options: [{ value: 'yes', label: messages.reseller.withUnpaid }],
  },
  {
    id: 'dates' as const,
    label: messages.stockMovement.date,
    options: [],
    isDates: true,
  },
  {
    id: 'statuses' as const,
    label: messages.settings.statusLabel,
    options: toOptions(texts.statuses),
  },
]

export function CustomerPurchases({ customerId }: { customerId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const seesSales = holdsRole(brand, saleReaders)

  return (
    <RecordRows
      label={texts.history}
      searchLabel={texts.searchPurchases}
      sorts={texts.purchaseSorts}
      filters={filters}
      empty={texts.noPurchases}
      queryKey={['customers', 'purchases', customerId]}
      loadPage={(page) => listPurchases(client, customerId, page)}
      table={purchaseTable(seesSales)}
    >
      {(purchase) => <PurchaseListRow purchase={purchase} seesSales={seesSales} />}
    </RecordRows>
  )
}

type PurchaseListRowProps = { purchase: PurchaseRow; seesSales: boolean }

function PurchaseListRow({ purchase, seesSales }: PurchaseListRowProps) {
  const page = purchasePage(purchase, seesSales)
  const row = (
    <RecordRow
      name={formatRupiah(purchase.amount)}
      detail={joinFacts([
        texts.purchaseKinds[purchase.kind],
        purchase.document_number,
        formatDay(purchase.happened_on),
        formatPieces(purchase.pieces),
        purchase.location_name,
        purchase.unpaid > 0 &&
          messages.reseller.owes.replace('{amount}', formatRupiah(purchase.unpaid)),
      ])}
      badge={<PurchaseStatus {...purchase} />}
      isLink={page !== null}
    />
  )
  return page ? (
    <Link {...page} className={rowClasses}>
      {row}
    </Link>
  ) : (
    <div className={cn(rowClasses, 'hover:bg-transparent')}>{row}</div>
  )
}
