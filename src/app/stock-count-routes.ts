import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { shellRoute } from './shell-routes'

function readCountSearch(
  search: Record<string, unknown>,
): ReturnType<typeof readModelSearch> & { count?: string } {
  return {
    ...readModelSearch(search),
    ...(typeof search.count === 'string' ? { count: search.count } : {}),
  }
}

export const stockCountRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/counts',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock-counts/counts-page'),
      'CountsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/counts/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock-counts/new-count-page'),
      'NewCountPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/counts/models/new',
    validateSearch: readCountSearch,
    component: lazyRouteComponent(
      () => import('@/features/stock-counts/counted-model-page'),
      'CountedModelPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/counts/$countId',
    component: lazyRouteComponent(
      () => import('@/features/stock-counts/count-page'),
      'CountPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/counts/$countId/finish',
    component: lazyRouteComponent(
      () => import('@/features/stock-counts/finish-count-page'),
      'FinishCountPage',
    ),
  }),
] as const
