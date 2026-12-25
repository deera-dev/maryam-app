import {
  createRootRoute,
  createRoute,
  createRouter,
  type RouterHistory,
} from '@tanstack/react-router'
import { AccountGate } from '@/features/accounts/account-gate'
import { ForgotPasswordPage } from '@/features/accounts/forgot-password-page'
import { NewPasswordPage } from '@/features/accounts/new-password-page'
import { SignInPage } from '@/features/accounts/sign-in-page'
import { SignUpPage } from '@/features/accounts/sign-up-page'
import { Layout } from './layout'
import { ErrorPage, HomePage, NotFoundPage } from './pages'

const rootRoute = createRootRoute({ component: Layout })

const accountRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'account',
  component: AccountGate,
})

const routeTree = rootRoute.addChildren([
  accountRoute.addChildren([
    createRoute({ getParentRoute: () => accountRoute, path: '/', component: HomePage }),
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-in',
    component: SignInPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-up',
    component: SignUpPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/forgot-password',
    component: ForgotPasswordPage,
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/new-password',
    component: NewPasswordPage,
  }),
])

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    scrollRestoration: true,
    ...(history ? { history } : {}),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>
  }
}
