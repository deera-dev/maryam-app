import { createRoute } from '@tanstack/react-router'
import { readBookSearch } from '@/features/payroll/book-search'
import { lazyPage } from './lazy-page'
import { signedInRoute } from './shell-routes'

export const printRoutes = [
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/shift',
    component: lazyPage(
      () => import('@/features/print-settings/shift-page'),
      'ShiftPage',
    ),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/payroll/$payday/recap',
    component: lazyPage(() => import('@/features/payroll/recap-page'), 'RecapPage'),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/payroll/$payday/slips',
    validateSearch: (search: Record<string, unknown>): { slip?: string } =>
      typeof search.slip === 'string' ? { slip: search.slip } : {},
    component: lazyPage(() => import('@/features/payroll/slips-page'), 'SlipsPage'),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/sales/$saleId',
    component: lazyPage(() => import('@/features/pos/receipt-page'), 'ReceiptPage'),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/returns/$returnId',
    component: lazyPage(() => import('@/features/pos/receipt-page'), 'ReturnReceiptPage'),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/worker-books',
    validateSearch: readBookSearch,
    component: lazyPage(() => import('@/features/payroll/books-page'), 'BooksPage'),
  }),
  createRoute({
    getParentRoute: () => signedInRoute,
    path: '/print/production/$modelId',
    component: lazyPage(() => import('@/features/sewing/receipt-page'), 'ReceiptPage'),
  }),
]
