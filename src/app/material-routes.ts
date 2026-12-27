import { createRoute } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const materialRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/suppliers/suppliers-page'),
      'SuppliersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/suppliers/new-supplier-page'),
      'NewSupplierPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers/$supplierId',
    component: lazyPage(
      () => import('@/features/suppliers/supplier-page'),
      'SupplierPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/fabrics/fabrics-page'), 'FabricsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/fabrics/new-fabric-page'),
      'NewFabricPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/$fabricId',
    component: lazyPage(() => import('@/features/fabrics/fabric-page'), 'FabricPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/names/$list',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/names-page'),
      'NamesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/names/$list/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/brand-settings/new-name-page'),
      'NewNamePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/names/$list/$nameId',
    component: lazyPage(() => import('@/features/brand-settings/name-page'), 'NamePage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/receive',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/fabrics/receive-fabric-page'),
      'ReceiveFabricPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/cuts',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/fabrics/cut-fabrics-page'),
      'CutFabricsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/lots',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/fabrics/fabric-lots-page'),
      'FabricLotsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/purchases/$purchaseId',
    component: lazyPage(
      () => import('@/features/purchases/purchase-page'),
      'PurchasePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/openings',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/purchases/openings-page'),
      'FabricOpeningsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/fabrics/openings/new',
    validateSearch: readDraftSearch,
    component: lazyPage(
      () => import('@/features/fabrics/new-opening-page'),
      'NewFabricOpeningPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/purchases/$purchaseId/prices',
    component: lazyPage(
      () => import('@/features/purchases/opening-prices-page'),
      'OpeningPricesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/purchases/$purchaseId/correct',
    component: lazyPage(
      () => import('@/features/purchases/correct-purchase-page'),
      'CorrectPurchasePage',
    ),
  }),
] as const
