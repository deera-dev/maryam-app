import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { shellRoute } from './shell-routes'

export const stockRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock/stock-page'),
      'StockPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/models/$modelId',
    component: lazyRouteComponent(
      () => import('@/features/stock/product-stock-page'),
      'ProductStockPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/movements',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock/movements-page'),
      'MovementsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock/openings-page'),
      'OpeningsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings/new',
    validateSearch: readModelSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock/new-opening-page'),
      'NewOpeningPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings/$openingId',
    component: lazyRouteComponent(
      () => import('@/features/stock/opening-page'),
      'OpeningPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/past-models/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock/new-past-model-page'),
      'NewPastModelPage',
    ),
  }),
] as const
