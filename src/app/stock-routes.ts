import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const stockRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/movements',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/stock/movements-page'), 'MovementsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/stock/openings-page'), 'OpeningsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings/new',
    validateSearch: readModelSearch,
    component: lazyPage(
      () => import('@/features/stock/new-opening-page'),
      'NewOpeningPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/openings/$openingId',
    component: lazyPage(() => import('@/features/stock/opening-page'), 'OpeningPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/past-models/$modelId',
    component: lazyPage(
      () => import('@/features/stock/correct-past-model-page'),
      'CorrectPastModelPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/past-models/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/stock/new-past-model-page'),
      'NewPastModelPage',
    ),
  }),
] as const
