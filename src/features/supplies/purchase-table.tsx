import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { type PurchaseSort, purchaseColumns } from '@/shared/purchases/purchase-columns'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { SupplyPurchase } from './buy-requests'

const { supplier, date, pricePerUnit, total } = purchaseColumns

export const purchaseTable: ListTable<SupplyPurchase, PurchaseSort> = {
  label: messages.supply.title,
  name: ({ supply_name }) => supply_name,
  detail: ({ document_number }) => document_number,
  badge: ({ voided_at }) => (voided_at ? <StatusBadge status="voided" /> : null),
  page: ({ purchase_id }) => ({
    to: '/purchases/$purchaseId',
    params: { purchaseId: purchase_id },
  }),
  columns: [
    supplier,
    date,
    {
      id: 'quantity',
      label: messages.purchase.quantity,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
      unit: ({ unit }) => messages.supply.units[unit].toLowerCase(),
    },
    pricePerUnit,
    total,
  ],
}
