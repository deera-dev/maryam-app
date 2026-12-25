import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute, signedInRoute } from './shell-routes'

function readNewOrder(search: Record<string, unknown>): {
  draft?: string
  like?: string
} {
  return {
    ...readDraftSearch(search),
    ...(typeof search.like === 'string' ? { like: search.like } : {}),
  }
}

export const workOrderRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/orders',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/work-orders/work-orders-page'),
      'WorkOrdersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/orders/new',
    validateSearch: readNewOrder,
    component: lazyRouteComponent(
      () => import('@/features/work-orders/new-work-order-page'),
      'NewWorkOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/orders/$orderId',
    component: lazyRouteComponent(
      () => import('@/features/work-orders/work-order-page'),
      'WorkOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/orders/$orderId/edit',
    component: lazyRouteComponent(
      () => import('@/features/work-orders/edit-work-order-page'),
      'EditWorkOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/orders/$orderId/cut',
    component: lazyRouteComponent(
      () => import('@/features/cutting/cut-order-page'),
      'CutOrderPage',
    ),
  }),
] as const

export const printWorkOrderRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/work-orders/$orderId',
  component: lazyRouteComponent(
    () => import('@/features/work-orders/print-work-order-page'),
    'PrintWorkOrderPage',
  ),
})
