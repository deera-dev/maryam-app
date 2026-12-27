import { createRoute, redirect } from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const productRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/products/products-page'),
      'ProductsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/prices',
    component: lazyPage(
      () => import('@/features/products/price-list-page'),
      'PriceListPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/costs',
    validateSearch: readListSearch,
    component: lazyPage(() => import('@/features/products/costs-page'), 'CostsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/costs/fill',
    component: lazyPage(
      () => import('@/features/products/cost-sheet/cost-sheet-page'),
      'CostSheetPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/costs',
    component: lazyPage(
      () => import('@/features/products/cost-form/set-costs-page'),
      'SetCostsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId',
    validateSearch: ({ tab }: Record<string, unknown>): { tab?: 'cost' } =>
      tab === 'cost' ? { tab } : {},
    component: lazyPage(() => import('@/features/products/product-page'), 'ProductPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/correct',
    component: lazyPage(
      () => import('@/features/cutting/correct-cutting-page'),
      'CorrectCuttingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/prices',
    component: lazyPage(() => import('@/features/products/prices-page'), 'PricesPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/minimums',
    component: lazyPage(
      () => import('@/features/products/minimums-page'),
      'MinimumsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/models',
    beforeLoad: () => {
      throw redirect({ to: '/products', replace: true })
    },
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/models/$modelId',
    beforeLoad: ({ params }) => {
      throw redirect({ to: '/products/$modelId', params, replace: true })
    },
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock',
    beforeLoad: () => {
      throw redirect({ to: '/products', replace: true })
    },
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/stock/models/$modelId',
    beforeLoad: ({ params }) => {
      throw redirect({ to: '/products/$modelId', params, replace: true })
    },
  }),
] as const
