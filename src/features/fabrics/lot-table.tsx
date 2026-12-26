import { priceHeading } from '@/shared/fabrics/fabric-price'
import { colorColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { type PurchaseSort, purchaseColumns } from '@/shared/purchases/purchase-columns'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { FabricLot } from './receive-requests'

const texts = messages.fabricLot
const { supplier, date, pricePerUnit, total } = purchaseColumns
const unitOf = ({ unit }: FabricLot) => messages.fabric.units[unit].toLowerCase()

export const lotTable: ListTable<FabricLot, PurchaseSort> = {
  label: messages.fabric.title,
  name: ({ fabric_name }) => fabric_name,
  detail: ({ code }) => code,
  badge: ({ voided_at }) => (voided_at ? <StatusBadge status="voided" /> : null),
  page: ({ purchase_id }) => ({
    to: '/purchases/$purchaseId',
    params: { purchaseId: purchase_id },
  }),
  columns: [
    colorColumn({ text: ({ colorway_name }) => colorway_name, isLong: true }),
    supplier,
    date,
    {
      id: 'quantity',
      label: texts.short,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
      unit: unitOf,
    },
    {
      id: 'remaining',
      label: texts.remaining,
      amount: ({ remaining }) => remaining,
      unit: unitOf,
    },
    { ...pricePerUnit, labelFor: priceHeading },
    total,
  ],
}
