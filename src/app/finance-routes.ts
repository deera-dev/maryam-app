import { createRoute } from '@tanstack/react-router'
import { readPaymentSearch } from '@/features/finance/debts/payment-search'
import { readPeriodSearch } from '@/features/finance/period'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const financeRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finance/cash-page'), 'CashPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/accounts/$cashAccountId',
    component: lazyPage(
      () => import('@/features/finance/account-book-page'),
      'AccountBookPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/entries/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finance/new-entry-page'),
      'NewEntryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/entries/$entryId',
    component: lazyPage(() => import('@/features/finance/entry-page'), 'EntryPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/transfers',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/finance/transfers-page'),
      'TransfersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/transfers/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finance/new-transfer-page'),
      'NewTransferPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/opening',
    validateSearch: readDraftSearch,
    component: lazyPage(() => import('@/features/finance/opening-page'), 'OpeningPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/balances',
    validateSearch: readPeriodSearch,
    component: lazyPage(() => import('@/features/finance/balances-page'), 'BalancesPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/debts',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/finance/debts/debts-page'), 'DebtsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/debts/pay',
    validateSearch: readPaymentSearch,
    component: lazyPage(
      () => import('@/features/finance/debts/new-payment-page'),
      'NewPaymentPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/debts/payments/$paymentId',
    component: lazyPage(
      () => import('@/features/finance/debts/payment-page'),
      'PaymentPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/categories',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/finance/categories-page'),
      'CategoriesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/categories/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finance/new-category-page'),
      'NewCategoryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/categories/$categoryId',
    component: lazyPage(() => import('@/features/finance/category-page'), 'CategoryPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/debts/opening',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/finance/debts/old-debts-page'),
      'OldDebtsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/finance/debts/$debtId',
    component: lazyPage(
      () => import('@/features/finance/debts/old-debt-page'),
      'OldDebtPage',
    ),
  }),
] as const
