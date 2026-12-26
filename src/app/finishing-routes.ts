import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readModelSearch } from '@/shared/product-models/model-search'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const finishingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/models-page'), 'ModelsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/$modelId',
    component: lazyPage(() => import('@/features/finishing/model-page'), 'ModelPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/work',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/work-page'), 'WorkPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/work/new',
    validateSearch: readModelSearch,
    component: lazyPage(
      () => import('@/features/finishing/record-work-page'),
      'RecordWorkPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/defects',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/defects-page'), 'DefectsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/defects/new',
    validateSearch: readModelSearch,
    component: lazyPage(
      () => import('@/features/finishing/record-defects-page'),
      'RecordDefectsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/workers',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/workers-page'), 'WorkersPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/batches-page'), 'BatchesPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches/new',
    validateSearch: readModelSearch,
    component: lazyPage(
      () => import('@/features/finishing/hand-over-page'),
      'HandOverPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches/waiting',
    component: lazyPage(
      () => import('@/features/finishing/waiting-batch-page'),
      'WaitingBatchPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches/$batchId',
    component: lazyPage(() => import('@/features/finishing/batch-page'), 'BatchPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches/$batchId/receive',
    component: lazyPage(
      () => import('@/features/finishing/receive-batch-page'),
      'ReceiveBatchPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/finishing-tasks',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/tasks-page'), 'TasksPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/finishing-tasks/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finishing/new-task-page'),
      'NewTaskPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/finishing-tasks/order',
    component: lazyPage(
      () => import('@/features/finishing/task-order-page'),
      'TaskOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/finishing-tasks/$taskId',
    component: lazyPage(() => import('@/features/finishing/task-page'), 'TaskPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/finishing-rates',
    component: lazyPage(() => import('@/features/finishing/rates-page'), 'RatesPage'),
  }),
] as const
