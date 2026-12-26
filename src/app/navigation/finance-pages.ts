import { messages } from '@/shared/messages'
import type { AppPage } from './app-pages'

export const financePages = {
  cash: {
    to: '/finance',
    name: messages.cash.title,
    icon: 'wallet',
    roles: 'money',
  },
  cashBalances: {
    to: '/finance/balances',
    name: messages.cashBalance.title,
    icon: 'coins',
    roles: 'money',
  },
  cashTransfers: {
    to: '/finance/transfers',
    name: messages.cashTransfer.title,
    icon: 'moneyOut',
    roles: 'money',
  },
  cashCategories: {
    to: '/finance/categories',
    name: messages.cashCategory.title,
    icon: 'label',
    roles: 'money',
  },
  recordCash: {
    to: '/finance/entries/new',
    name: messages.cashEntry.title,
    icon: 'moneyOut',
    roles: 'money',
  },
} satisfies Record<string, AppPage>
