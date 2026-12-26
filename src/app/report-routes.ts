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
] as const
