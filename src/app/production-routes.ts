import { createRoute } from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const productionRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/production',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/production/production-page'),
      'ProductionPage',
    ),
  }),
] as const
