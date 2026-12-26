import { createRoute } from '@tanstack/react-router'
import { readOrderSearch } from '@/features/distribution/orders/order-search'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute, signedInRoute } from './shell-routes'

export const orderRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/distribution/orders/orders-page'),
      'OrdersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/new',
    validateSearch: readOrderSearch,
    component: lazyPage(
      () => import('@/features/distribution/orders/new-order-page'),
      'NewOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/returns',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/distribution/returns/order-returns-page'),
      'OrderReturnsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/returns/$returnId',
    component: lazyPage(
      () => import('@/features/distribution/returns/order-return-page'),
      'OrderReturnPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/$orderId',
    component: lazyPage(
      () => import('@/features/distribution/orders/order-page'),
      'OrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/$orderId/edit',
    component: lazyPage(
      () => import('@/features/distribution/orders/edit-order-page'),
      'EditOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/orders/$orderId/return',
    component: lazyPage(
      () => import('@/features/distribution/returns/new-order-return-page'),
      'NewOrderReturnPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/resellers',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/distribution/resellers/resellers-page'),
      'ResellersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/resellers/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/distribution/resellers/new-reseller-page'),
      'NewResellerPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/resellers/$resellerId',
    component: lazyPage(
      () => import('@/features/distribution/resellers/reseller-page'),
      'ResellerPage',
    ),
  }),
] as const

export const printOrderRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/orders/$orderId',
  component: lazyPage(
    () => import('@/features/distribution/orders/print-order-page'),
    'PrintOrderPage',
  ),
})
