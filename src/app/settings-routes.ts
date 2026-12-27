import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const settingsRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/brand',
    component: lazyPage(
      () => import('@/features/brand-settings/brand-settings-page'),
      'BrandSettingsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings',
    component: lazyPage(
      () => import('@/features/brand-settings/settings-page'),
      'SettingsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/history',
    validateSearch: readListSearch,
    component: lazyPage(() => import('./history/history-page'), 'HistoryPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/locations',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/locations-page'),
      'LocationsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/locations/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/new-location-page'),
      'NewLocationPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/locations/$locationId',
    component: lazyPage(
      () => import('@/features/brand-settings/location-page'),
      'LocationPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/sizes',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/sizes-page'),
      'SizesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/sizes/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/new-size-page'),
      'NewSizePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/sizes/order',
    component: lazyPage(
      () => import('@/features/brand-settings/size-order-page'),
      'SizeOrderPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/sizes/$sizeId',
    component: lazyPage(() => import('@/features/brand-settings/size-page'), 'SizePage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/fixed-costs',
    component: lazyPage(
      () => import('@/features/fixed-costs/fixed-costs-page'),
      'FixedCostsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/fixed-costs/$sheetId',
    component: lazyPage(
      () => import('@/features/fixed-costs/fixed-cost-sheet-page'),
      'FixedCostSheetPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/standard-costs',
    component: lazyPage(
      () => import('@/features/standard-costs/standard-costs-page'),
      'StandardCostsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/year-closing',
    component: lazyPage(
      () => import('@/features/year-closing/year-closing-page'),
      'YearClosingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/printing',
    component: lazyPage(
      () => import('@/features/print-settings/printing-page'),
      'PrintingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cash-accounts',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/cash-accounts-page'),
      'CashAccountsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cash-accounts/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/new-cash-account-page'),
      'NewCashAccountPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/cash-accounts/$cashAccountId',
    component: lazyPage(
      () => import('@/features/brand-settings/cash-account-page'),
      'CashAccountPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/doubleco',
    component: lazyPage(
      () => import('@/features/doubleco/doubleco-page'),
      'DoublecoPage',
    ),
  }),
] as const
