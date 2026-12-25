import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute } from './shell-routes'

export const cuttingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/cutting/cutters-page'),
      'CuttersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/cutting/new-cutter-page'),
      'NewCutterPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cutters/$cutterId',
    component: lazyRouteComponent(
      () => import('@/features/cutting/cutter-page'),
      'CutterPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cutting',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/cutting/record-cutting-page'),
      'RecordCuttingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/models',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/cutting/models-page'),
      'ModelsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/models/$modelId',
    component: lazyRouteComponent(
      () => import('@/features/cutting/model-page'),
      'ModelPage',
    ),
  }),
] as const
