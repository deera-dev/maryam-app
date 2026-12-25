import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute, signedInRoute } from './shell-routes'

export const deliveryRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/distribution/deliveries-page'),
      'DeliveriesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/distribution/send-goods-page'),
      'SendGoodsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/$deliveryId',
    component: lazyRouteComponent(
      () => import('@/features/distribution/delivery-page'),
      'DeliveryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deliveries/$deliveryId/receive',
    component: lazyRouteComponent(
      () => import('@/features/distribution/receive-goods-page'),
      'ReceiveGoodsPage',
    ),
  }),
] as const

export const printDeliveryRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/deliveries/$deliveryId',
  component: lazyRouteComponent(
    () => import('@/features/distribution/print-delivery-page'),
    'PrintDeliveryPage',
  ),
})
