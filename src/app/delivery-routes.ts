import { createRoute } from '@tanstack/react-router'
import { readSendSearch } from '@/features/distribution/send-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute, signedInRoute } from './shell-routes'

export const deliveryRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/distribution/deliveries-page'),
      'DeliveriesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/waiting',
    component: lazyPage(
      () => import('@/features/distribution/waiting-delivery-page'),
      'WaitingDeliveryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/new',
    validateSearch: readSendSearch,
    component: lazyPage(
      () => import('@/features/distribution/send-goods-page'),
      'SendGoodsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/$deliveryId',
    component: lazyPage(
      () => import('@/features/distribution/delivery-page'),
      'DeliveryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/$deliveryId/receive',
    component: lazyPage(
      () => import('@/features/distribution/receive-goods-page'),
      'ReceiveGoodsPage',
    ),
  }),
] as const

export const printDeliveryRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/deliveries/$deliveryId',
  component: lazyPage(
    () => import('@/features/distribution/print-delivery-page'),
    'PrintDeliveryPage',
  ),
})
