import { saleReaders, saleStaff } from '@/features/pos/sale-roles'
import { messages } from '@/shared/messages'

export const salesPages = {
  sell: {
    to: '/sales/new',
    name: messages.sale.sell,
    icon: 'basket',
    roles: saleStaff,
  },
  sales: {
    to: '/sales',
    name: messages.sale.title,
    icon: 'receipt',
    roles: saleReaders,
  },
} as const
