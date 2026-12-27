import { createRoute } from '@tanstack/react-router'
import type { PrintChoice } from '@/features/sewing/card-requests'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute, signedInRoute } from './shell-routes'

function readManyCardsSearch(
  search: Record<string, unknown>,
): ReturnType<typeof readDraftSearch> & { models?: string } {
  return {
    ...readDraftSearch(search),
    ...(typeof search.models === 'string' ? { models: search.models } : {}),
  }
}

export const sewingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/sewing/models-to-sew-page'),
      'ModelsToSewPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/scan',
    validateSearch: readDraftSearch,
    component: lazyPage(() => import('@/features/sewing/scan-page'), 'ScanPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/cards/new',
    validateSearch: readManyCardsSearch,
    component: lazyPage(
      () => import('@/features/sewing/many-cards/many-cards-page'),
      'ManyCardsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/$modelId',
    component: lazyPage(
      () => import('@/features/sewing/model-to-sew-page'),
      'ModelToSewPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing/$modelId/new',
    component: lazyPage(
      () => import('@/features/sewing/issue-cards-page'),
      'IssueCardsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing-cards',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/sewing/cards-page'), 'CardsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/sewing-cards/$cardId',
    component: lazyPage(() => import('@/features/sewing/card-page'), 'CardPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/workers/workers-page'), 'WorkersPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/workers/new-worker-page'),
      'NewWorkerPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers/fill',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/workers/worker-sheet/worker-sheet-page'),
      'WorkerSheetPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/workers/$workerId',
    component: lazyPage(() => import('@/features/workers/worker-page'), 'WorkerPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/wage-rates',
    component: lazyPage(
      () => import('@/features/wages/wage-rates-page'),
      'WageRatesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/wages/workshops-page'), 'WorkshopsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/wages/new-workshop-page'),
      'NewWorkshopPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/workshops/$workshopId',
    component: lazyPage(() => import('@/features/wages/workshop-page'), 'WorkshopPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/deductions',
    component: lazyPage(
      () => import('@/features/sewing/inspections/deductions-page'),
      'DeductionsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/reject-reasons/reasons-page'),
      'ReasonsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/reject-reasons/new-reason-page'),
      'NewReasonPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/reject-reasons/$reasonId',
    component: lazyPage(
      () => import('@/features/reject-reasons/reason-page'),
      'ReasonPage',
    ),
  }),
] as const

function readPrintSearch({
  model,
  card,
  batch,
  new: isNew,
}: Record<string, unknown>): PrintChoice {
  return {
    ...(model ? { model: String(model) } : {}),
    ...(card ? { card: String(card) } : {}),
    ...(batch ? { batch: String(batch) } : {}),
    ...(isNew ? { new: true } : {}),
  }
}

export const printCardsRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/sewing-cards',
  validateSearch: readPrintSearch,
  component: lazyPage(
    () => import('@/features/sewing/print-cards-page'),
    'PrintCardsPage',
  ),
})
