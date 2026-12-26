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
] as const
