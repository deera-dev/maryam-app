import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute } from './shell-routes'

export const sewingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/workers/workers-page'),
      'WorkersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/workers/new-worker-page'),
      'NewWorkerPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers/$workerId',
    component: lazyRouteComponent(
      () => import('@/features/workers/worker-page'),
      'WorkerPage',
    ),
  }),
] as const
