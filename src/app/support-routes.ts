import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const supportRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/problem-reports',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/support/problem-reports-page'),
      'ProblemReportsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/problem-reports/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/support/new-problem-report-page'),
      'NewProblemReportPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/problem-reports/$reportId',
    component: lazyPage(
      () => import('@/features/support/problem-report-page'),
      'ProblemReportPage',
    ),
  }),
]
