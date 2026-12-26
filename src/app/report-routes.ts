import { createRoute } from '@tanstack/react-router'
import { readReportSearch } from '@/features/reports/report-search'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const reportRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/sales',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/sales-report-page'),
      'SalesReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/profit',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/profit-report-page'),
      'ProfitReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/stock',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/stock-report-page'),
      'StockReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/production',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/production-report-page'),
      'ProductionReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/wages',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/wages-report-page'),
      'WagesReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/cash',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/cash-report-page'),
      'CashReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/materials',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/materials-report-page'),
      'MaterialsReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/reports/rejects',
    validateSearch: readReportSearch,
    component: lazyPage(
      () => import('@/features/reports/rejects-report-page'),
      'RejectsReportPage',
    ),
  }),
] as const
