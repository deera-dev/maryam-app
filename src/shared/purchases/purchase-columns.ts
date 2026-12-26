import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type TableColumn } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'

const texts = messages.purchase

type Enums = Database['public']['Enums']
export type PurchaseSort = Enums['purchase_sort']

export type OptionalFacts = {
  supplier_name: string | null
  price_per_unit: number | null
  total_price: number | null
  voided_at: string | null
}

export type PurchaseFacts = {
  supplier_name: string | null
  purchased_on: string
  payment: Enums['purchase_payment']
  price_per_unit: number | null
  total_price: number | null
  is_unpriced: boolean
}

export function describeSource({
  payment,
  is_unpriced,
}: Pick<PurchaseFacts, 'payment' | 'is_unpriced'>) {
  return joinFacts([
    payment !== 'cash' && texts.sources[payment],
    is_unpriced && messages.openingMaterial.unpriced,
  ])
}

export const purchaseColumns = {
  supplier: {
    id: 'supplier',
    label: texts.supplier,
    text: ({ supplier_name }) => supplier_name ?? '-',
  },
  date: {
    id: 'date',
    label: texts.date,
    sort: 'newest',
    text: (purchase) =>
      joinFacts([formatDay(purchase.purchased_on), describeSource(purchase)]),
  },
  pricePerUnit: {
    id: 'price-per-unit',
    label: texts.pricePerUnit,
    amount: ({ price_per_unit }) => price_per_unit,
  },
  total: {
    id: 'total',
    label: texts.totalPrice,
    sort: 'price',
    amount: ({ total_price }) => total_price,
  },
} satisfies Record<string, TableColumn<PurchaseFacts, PurchaseSort>>
