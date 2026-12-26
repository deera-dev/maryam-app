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
  returns: {
    to: '/sales/returns',
    name: messages.salesReturn.title,
    icon: 'history',
    roles: saleReaders,
  },
  closeDrawer: {
    to: '/cash-closings/new',
    name: messages.cashClosing.title,
    icon: 'coins',
    roles: saleStaff,
  },
  cashClosings: {
    to: '/cash-closings',
    name: messages.cashClosing.history,
    icon: 'clipboard',
    roles: saleReaders,
  },
} as const
