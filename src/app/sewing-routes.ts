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
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/wage-rates',
    component: lazyRouteComponent(
      () => import('@/features/wages/wage-rates-page'),
      'WageRatesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/wages/workshops-page'),
      'WorkshopsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/wages/new-workshop-page'),
      'NewWorkshopPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops/$workshopId',
    component: lazyRouteComponent(
      () => import('@/features/wages/workshop-page'),
      'WorkshopPage',
    ),
  }),
] as const
