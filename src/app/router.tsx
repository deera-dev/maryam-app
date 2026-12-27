import {
  createRoute,
  createRouter,
  type RouterHistory,
  redirect,
} from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { cuttingRoutes } from './cutting-routes'
import { deliveryRoutes, printDeliveryRoute } from './delivery-routes'
import { financeRoutes } from './finance-routes'
import { finishingRoutes } from './finishing-routes'
import { guideRoutes, printGuideRoute } from './guide-routes'
import { lazyPage } from './lazy-page'
import { materialRoutes } from './material-routes'
import { HomePage } from './navigation/home-page'
import { MenuPage } from './navigation/menu-page'
import { notificationRoutes } from './notification-routes'
import { orderRoutes, printOrderRoute } from './order-routes'
import { ErrorPage, NotFoundPage } from './pages'
import { payrollRoutes } from './payroll-routes'
import { printRoutes } from './print-routes'
import { productRoutes } from './product-routes'
import { productionRoutes } from './production-routes'
import { reportRoutes } from './report-routes'
import { printSalariesRoute, salaryRoutes } from './salary-routes'
import { salesRoutes } from './sales-routes'
import { settingsRoutes } from './settings-routes'
import { printCardsRoute, sewingRoutes } from './sewing-routes'
import { rootRoute, shellRoute, signedInRoute } from './shell-routes'
import { stockCountRoutes } from './stock-count-routes'
import { stockRoutes } from './stock-routes'
import { supplyRoutes } from './supply-routes'
import { supportRoutes } from './support-routes'
import { printWorkOrderRoute, workOrderRoutes } from './work-order-routes'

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
        path: '/search',
        validateSearch: readListSearch,
        component: lazyPage(() => import('./search/search-page'), 'SearchPage'),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/history',
        beforeLoad: () => {
          throw redirect({ to: '/', replace: true })
        },
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/tasks/$task',
        beforeLoad: () => {
          throw redirect({ to: '/menu', replace: true })
        },
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff',
        validateSearch: readListSearch,
        component: lazyPage(() => import('@/features/staff/staff-page'), 'StaffPage'),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff/password-requests',
        validateSearch: readListSearch,
        component: lazyPage(
          () => import('@/features/staff/password-requests-page'),
          'PasswordRequestsPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff/new',
        component: lazyPage(
          () => import('@/features/staff/new-staff-page'),
          'NewStaffPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/staff/$staffId',
        component: lazyPage(
          () => import('@/features/staff/staff-detail-page'),
          'StaffDetailPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/account',
        component: lazyPage(
          () => import('@/features/accounts/account-page'),
          'AccountPage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/account/profile',
        component: lazyPage(
          () => import('@/features/accounts/profile-page'),
          'ProfilePage',
        ),
      }),
      createRoute({
        getParentRoute: () => shellRoute,
        path: '/account/drafts',
        validateSearch: readListSearch,
        component: lazyPage(
          () => import('@/features/accounts/drafts-page'),
          'DraftsPage',
        ),
      }),
      ...materialRoutes,
      ...supplyRoutes,
      ...productRoutes,
      ...productionRoutes,
      ...cuttingRoutes,
      ...workOrderRoutes,
      ...stockRoutes,
      ...stockCountRoutes,
      ...deliveryRoutes,
      ...orderRoutes,
      ...salesRoutes,
      ...sewingRoutes,
      ...finishingRoutes,
      ...payrollRoutes,
      ...financeRoutes,
      ...reportRoutes,
      ...salaryRoutes,
      ...settingsRoutes,
      ...notificationRoutes,
      ...supportRoutes,
      ...guideRoutes,
    ]),
    printDeliveryRoute,
    printOrderRoute,
    printWorkOrderRoute,
    printCardsRoute,
    printSalariesRoute,
    printGuideRoute,
    ...printRoutes,
  ]),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-in',
    component: lazyPage(() => import('@/features/accounts/sign-in-page'), 'SignInPage'),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/sign-up',
    component: lazyPage(() => import('@/features/accounts/sign-up-page'), 'SignUpPage'),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: '/forgot-password',
    component: lazyPage(
      () => import('@/features/accounts/forgot-password-page'),
      'ForgotPasswordPage',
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
    comesBack?: boolean
  }
}
