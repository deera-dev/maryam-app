import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  type RouterHistory,
} from '@tanstack/react-router'
import { AccountGate } from '@/features/accounts/account-gate'
import { Layout } from './layout'
import { ErrorPage, HomePage, NotFoundPage } from './pages'

const rootRoute = createRootRoute({ component: Layout })

const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  component: AccountGate,
})

const routeTree = rootRoute.addChildren([
  signedInRoute.addChildren([
    createRoute({ getParentRoute: () => signedInRoute, path: '/', component: HomePage }),
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/account',
    component: lazyRouteComponent(
      () => import('@/features/accounts/account-page'),
      'AccountPage',
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-in',
    component: lazyRouteComponent(
      () => import('@/features/accounts/sign-in-page'),
      'SignInPage',
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-up',
    component: lazyRouteComponent(
      () => import('@/features/accounts/sign-up-page'),
      'SignUpPage',
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/forgot-password',
    component: lazyRouteComponent(
      () => import('@/features/accounts/forgot-password-page'),
      'ForgotPasswordPage',
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/new-password',
    component: lazyRouteComponent(
      () => import('@/features/accounts/new-password-page'),
      'NewPasswordPage',
    ),
  }),
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    defaultPreload: 'intent',
    scrollRestoration: true,
    ...(history ? { history } : {}),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }

  interface HistoryState {
    overlay?: string
    staysHome?: boolean
  }
}
