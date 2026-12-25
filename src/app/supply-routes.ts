import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { shellRoute } from './shell-routes'

export const supplyRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/supplies-page'),
      'SuppliesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/new-supply-page'),
      'NewSupplyPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/buy',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/buy-supply-page'),
      'BuySupplyPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/use',
    validateSearch: readModelSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/record-usage-page'),
      'RecordUsagePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/purchases',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/supply-purchases-page'),
      'SupplyPurchasesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/usages',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/supply-usages-page'),
      'SupplyUsagesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/supplies/$supplyId',
    component: lazyRouteComponent(
      () => import('@/features/supplies/supply-page'),
      'SupplyPage',
    ),
  }),
] as const
