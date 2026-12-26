import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const cuttingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/cutting/cutters-page'), 'CuttersPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/cutting/new-cutter-page'),
      'NewCutterPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters/$cutterId',
    component: lazyPage(() => import('@/features/cutting/cutter-page'), 'CutterPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/cutting/record-cutting-page'),
      'RecordCuttingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting/spreads',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/cutting-wages/spreads-page'),
      'SpreadsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutting-rates',
    component: lazyPage(
      () => import('@/features/cutting-wages/cutting-rates-page'),
      'CuttingRatesPage',
    ),
  }),
] as const
