import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import type { PrintChoice } from '@/features/sewing/card-requests'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute, signedInRoute } from './shell-routes'

export const sewingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/sewing/models-to-sew-page'),
      'ModelsToSewPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/scan',
    component: lazyRouteComponent(
      () => import('@/features/sewing/scan-page'),
      'ScanPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/$modelId',
    component: lazyRouteComponent(
      () => import('@/features/sewing/model-to-sew-page'),
      'ModelToSewPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/$modelId/new',
    component: lazyRouteComponent(
      () => import('@/features/sewing/issue-cards-page'),
      'IssueCardsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing-cards',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/sewing/cards-page'),
      'CardsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing-cards/$cardId',
    component: lazyRouteComponent(
      () => import('@/features/sewing/card-page'),
      'CardPage',
    ),
  }),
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
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deductions',
    component: lazyRouteComponent(
      () => import('@/features/sewing/inspections/deductions-page'),
      'DeductionsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/reject-reasons/reasons-page'),
      'ReasonsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/reject-reasons/new-reason-page'),
      'NewReasonPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons/$reasonId',
    component: lazyRouteComponent(
      () => import('@/features/reject-reasons/reason-page'),
      'ReasonPage',
    ),
  }),
] as const

function readPrintSearch({
  model,
  card,
  new: isNew,
}: Record<string, unknown>): PrintChoice {
  return {
    ...(model ? { model: String(model) } : {}),
    ...(card ? { card: String(card) } : {}),
    ...(isNew ? { new: true } : {}),
  }
}

export const printCardsRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/sewing-cards',
  validateSearch: readPrintSearch,
  component: lazyRouteComponent(
    () => import('@/features/sewing/print-cards-page'),
    'PrintCardsPage',
  ),
})
