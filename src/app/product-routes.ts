import { createRoute, lazyRouteComponent, redirect } from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { shellRoute } from './shell-routes'

export const productRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products',
    validateSearch: readListSearch,
    component: lazyRouteComponent(
      () => import('@/features/products/products-page'),
      'ProductsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/prices',
    component: lazyRouteComponent(
      () => import('@/features/products/price-list-page'),
      'PriceListPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId',
    component: lazyRouteComponent(
      () => import('@/features/products/product-page'),
      'ProductPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/correct',
    component: lazyRouteComponent(
      () => import('@/features/cutting/correct-cutting-page'),
      'CorrectCuttingPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/products/$modelId/prices',
    component: lazyRouteComponent(
      () => import('@/features/products/prices-page'),
      'PricesPage',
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
