import { createRoute } from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { readWorkerSearch } from '@/shared/workers/worker-search'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

const payrollPage = lazyPage(
  () => import('@/features/payroll/payroll-page'),
  'PayrollPage',
)

export const payrollRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/payroll',
    validateSearch: readListSearch,
    component: payrollPage,
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/payroll/$payday',
    validateSearch: readListSearch,
    component: payrollPage,
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/payroll/slips/$slipId',
    component: lazyPage(() => import('@/features/payroll/slip-page'), 'SlipPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/payroll/$payday/$workerId',
    component: lazyPage(
      () => import('@/features/payroll/open-line-page'),
      'OpenLinePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-advances',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/cash-advances/advances-page'),
      'AdvancesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-advances/new',
    validateSearch: readWorkerSearch,
    component: lazyPage(
      () => import('@/features/cash-advances/new-advance-page'),
      'NewAdvancePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/cash-advances/$workerId',
    component: lazyPage(
      () => import('@/features/cash-advances/advance-book-page'),
      'AdvanceBookPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/pay-adjustments',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/pay-adjustments/adjustments-page'),
      'AdjustmentsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/pay-adjustments/new',
    validateSearch: readWorkerSearch,
    component: lazyPage(
      () => import('@/features/pay-adjustments/new-adjustment-page'),
      'NewAdjustmentPage',
    ),
  }),
]
