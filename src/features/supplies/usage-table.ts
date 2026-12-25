import { formatDay } from '@/shared/format'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { PurchaseSort } from '@/shared/purchases/purchase-columns'
import type { SupplyUsage } from '@/shared/supplies/usage-queries'

const texts = messages.supplyUsage

export const usageTable: ListTable<SupplyUsage, PurchaseSort> = {
  label: messages.cutting.code,
  name: ({ model_code }) => model_code,
  page: ({ product_model_id }) => ({
    to: '/products/$modelId',
    params: { modelId: product_model_id },
  }),
  columns: [
    { id: 'supply', label: texts.supply, text: ({ supply_name }) => supply_name },
    {
      id: 'date',
      label: texts.date,
      sort: 'newest',
      text: ({ used_on }) => formatDay(used_on),
    },
    {
      id: 'recorder',
      label: texts.recordedBy,
      text: ({ created_by_name }) => created_by_name,
    },
    { id: 'note', label: messages.purchase.noteShort, text: ({ note }) => note },
    {
      id: 'quantity',
      label: messages.purchase.quantity,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
      unit: ({ unit }) => messages.supply.units[unit].toLowerCase(),
    },
    {
      id: 'cost',
      label: texts.cost,
      sort: 'price',
      amount: ({ total_cost }) => total_cost,
    },
  ],
}
