import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  type RouterHistory,
} from '@tanstack/react-router'
import { AccountGate } from '@/features/accounts/account-gate'
import { readListSearch } from '@/shared/list/use-list-choices'
import { Layout } from './layout'
import { AppShell } from './navigation/app-shell'
import { HomePage } from './navigation/home-page'
import { MenuPage } from './navigation/menu-page'
import { HistoryPage, TaskPage } from './navigation/soon-page'
import { ErrorPage, NotFoundPage } from './pages'

const rootRoute = createRootRoute({ component: Layout })

const signedInRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'signed-in',
  component: AccountGate,
})

const shellRoute = createRoute({
  getParentRoute: () => signedInRoute,
  id: 'shell',
  component: AppShell,
})

const routeTree = rootRoute.addChildren([
  signedInRoute.addChildren([
    shellRoute.addChildren([
      createRoute({ getParentRoute: () => shellRoute, path: '/', component: HomePage }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/menu',
        component: MenuPage,
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/history',
        component: HistoryPage,
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/tasks/$task',
        component: TaskPage,
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff',
        validateSearch: readListSearch,
        component: lazyRouteComponent(
          () => import('@/features/staff/staff-page'),
          'StaffPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff/$staffId',
        component: lazyRouteComponent(
          () => import('@/features/staff/staff-detail-page'),
          'StaffDetailPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/account',
        component: lazyRouteComponent(
          () => import('@/features/accounts/account-page'),
          'AccountPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/account/profile',
        component: lazyRouteComponent(
          () => import('@/features/accounts/profile-page'),
          'ProfilePage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/settings/brand',
        component: lazyRouteComponent(
          () => import('@/features/brand-settings/brand-settings-page'),
          'BrandSettingsPage',
        ),
      }),
    ]),
  ]),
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
