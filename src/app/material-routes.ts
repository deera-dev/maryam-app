import { createRoute, lazyRouteComponent } from '@tanstack/react-router'
import { readDraftSearch } from '@/shared/drafts/draft-search'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute } from './shell-routes'

export const materialRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/suppliers/suppliers-page'),
      'SuppliersPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers/new',
    validateSearch: readDraftSearch,
    component: lazyRouteComponent(
      () => import('@/features/suppliers/new-supplier-page'),
      'NewSupplierPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/suppliers/$supplierId',
    component: lazyRouteComponent(
      () => import('@/features/suppliers/supplier-page'),
      'SupplierPage',
    ),
  }),
] as const
