import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const supplyRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/supplies/supplies-page'),
      'SuppliesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/supplies/new-supply-page'),
      'NewSupplyPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/buy',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/supplies/buy-supply-page'),
      'BuySupplyPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/use',
    validateSearch: readModelSearch,
    component: lazyPage(
      () => import('@/features/supplies/record-usage-page'),
      'RecordUsagePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/purchases',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/supplies/supply-purchases-page'),
      'SupplyPurchasesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/usages',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/supplies/supply-usages-page'),
      'SupplyUsagesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/$supplyId',
    component: lazyPage(() => import('@/features/supplies/supply-page'), 'SupplyPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/openings',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/purchases/openings-page'),
      'SupplyOpeningsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/openings/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/supplies/new-opening-page'),
      'NewSupplyOpeningPage',
    ),
  }),
] as const
