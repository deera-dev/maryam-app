import { orderKeepers } from '@/features/distribution/orders/order-roles'
import { messages } from '@/shared/messages'
import { locationKeepers, orderReaders, stockReaders } from '@/shared/stock/stock-roles'
import type { AppPage } from './app-pages'

export const distributionPages = {
  deliveries: {
    to: '/deliveries',
    name: messages.delivery.title,
    icon: 'receipt',
    roles: stockReaders,
  },
  shipGoods: {
    to: '/deliveries/new',
    name: messages.delivery.send,
    icon: 'box',
    roles: locationKeepers,
  },
  orders: {
    to: '/orders',
    name: messages.order.title,
    icon: 'basket',
    roles: orderReaders,
  },
  newOrder: {
    to: '/orders/new',
    name: messages.order.add,
    icon: 'receipt',
    roles: orderKeepers,
  },
  orderReturns: {
    to: '/orders/returns',
    name: messages.orderReturn.title,
    icon: 'history',
    roles: orderReaders,
  },
  resellers: {
    to: '/resellers',
    name: messages.reseller.title,
    icon: 'people',
    roles: orderReaders,
  },
  customers: {
    to: '/customers',
    name: messages.customer.title,
    icon: 'people',
    roles: orderReaders,
  },
} satisfies Record<string, AppPage>
