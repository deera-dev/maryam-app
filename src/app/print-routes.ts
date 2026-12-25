import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readBookSearch } from '@/features/payroll/book-search'
import { signedInRoute } from './shell-routes'

export const printRoutes = [
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/payroll/$payday/recap',
    component: lazyRouteComponent(
      () => import('@/features/payroll/recap-page'),
      'RecapPage',
    ),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/payroll/$payday/slips',
    validateSearch: (search: Record<string, unknown>): { slip?: string } =>
      typeof search.slip === 'string' ? { slip: search.slip } : {},
    component: lazyRouteComponent(
      () => import('@/features/payroll/slips-page'),
      'SlipsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/worker-books',
    validateSearch: readBookSearch,
    component: lazyRouteComponent(
      () => import('@/features/payroll/books-page'),
      'BooksPage',
    ),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/production/$modelId',
    component: lazyRouteComponent(
      () => import('@/features/sewing/receipt-page'),
      'ReceiptPage',
    ),
  }),
]
