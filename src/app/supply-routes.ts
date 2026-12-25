import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute } from './shell-routes'

function readUsageSearch(
  search: Record<string, unknown>,
): ReturnType<typeof readDraftSearch> & { model?: string } {
  return {
    ...readDraftSearch(search),
    ...(typeof search.model === 'string' ? { model: search.model } : {}),
  }
}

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
    validateSearch: readUsageSearch,
    component: lazyRouteComponent(
      () => import('@/features/supplies/use-supplies-page'),
      'UseSuppliesPage',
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
    path: '/supplies/$supplyId',
    component: lazyRouteComponent(
      () => import('@/features/supplies/supply-page'),
      'SupplyPage',
    ),
  }),
] as const
