import { createRoute } from '@tanstack/react-router'
import { readSummarySearch } from '@/features/notifications/summary-day'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute } from './shell-routes'

export const notificationRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/notifications',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/notifications/notifications-page'),
      'NotificationsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/notifications/$notificationId',
    component: lazyPage(
      () => import('@/features/notifications/open-notification-page'),
      'OpenNotificationPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/daily-summary',
    validateSearch: readSummarySearch,
    component: lazyPage(
      () => import('@/features/notifications/daily-summary-page'),
      'DailySummaryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/settings/daily-summary',
    component: lazyPage(
      () => import('@/features/notifications/summary-settings-page'),
      'SummarySettingsPage',
    ),
  }),
]
