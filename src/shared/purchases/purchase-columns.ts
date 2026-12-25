import type { Database } from '@/lib/database.types'
import { formatDay } from '@/shared/format'
import { joinFacts, type TableColumn } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'

const texts = messages.purchase

type Enums = Database['public']['Enums']
export type PurchaseSort = Enums['purchase_sort']

export type PurchaseFacts = {
  supplier_name: string
  purchased_on: string
  payment: Enums['purchase_payment']
  price_per_unit: number | null
  total_price: number | null
}

export const purchaseColumns = {
  supplier: {
    id: 'supplier',
    label: texts.supplier,
    text: ({ supplier_name }) => supplier_name,
  },
  date: {
    id: 'date',
    label: texts.date,
    sort: 'newest',
    text: ({ purchased_on, payment }) =>
      joinFacts([formatDay(purchased_on), payment === 'credit' && texts.payments.credit]),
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
