import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const finishingRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finishing/batches-page'), 'BatchesPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finishing/batches/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finishing/hand-over-page'),
      'HandOverPage',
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
