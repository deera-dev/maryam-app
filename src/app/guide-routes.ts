import { createRoute } from '@tanstack/react-router'
import { readGuideSearch } from './guide/guide-search'
import { lazyPage } from './lazy-page'
import { shellRoute, signedInRoute } from './shell-routes'

export const guideRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/guide',
    validateSearch: readGuideSearch,
    component: lazyPage(() => import('./guide/guide-page'), 'GuidePage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/guide/$topicId',
    validateSearch: readGuideSearch,
    component: lazyPage(() => import('./guide/topic-page'), 'TopicPage'),
  }),
]

export const printGuideRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/guide',
  validateSearch: readGuideSearch,
  component: lazyPage(() => import('./guide/print-guide-page'), 'PrintGuidePage'),
})
