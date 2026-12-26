import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const salesRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/pos/sales-page'), 'SalesPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales/new',
    validateSearch: readDraftSearch,
    component: lazyPage(() => import('@/features/pos/new-sale-page'), 'NewSalePage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales/$saleId',
    component: lazyPage(() => import('@/features/pos/sale-page'), 'SalePage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales/$saleId/return',
    component: lazyPage(() => import('@/features/pos/new-return-page'), 'NewReturnPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales/returns',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/pos/returns-page'), 'ReturnsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sales/returns/$returnId',
    component: lazyPage(() => import('@/features/pos/return-page'), 'ReturnPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-closings',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/pos/closings-page'), 'ClosingsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-closings/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/pos/close-drawer-page'),
      'CloseDrawerPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-closings/$closingId',
    component: lazyPage(() => import('@/features/pos/closing-page'), 'ClosingPage'),
  }),
] as const
