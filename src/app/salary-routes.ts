import { createRoute } from '@tanstack/react-router'
import { readListSearch } from '@/shared/list/use-list-choices'
import { lazyPage } from './lazy-page'
import { shellRoute, signedInRoute } from './shell-routes'

const salariesPage = lazyPage(
  () => import('@/features/salaries/salaries-page'),
  'SalariesPage',
)

function readTexts<Key extends string>(...keys: Key[]) {
  return (search: Record<string, unknown>) =>
    Object.fromEntries(
      keys.flatMap((key) =>
        typeof search[key] === 'string' ? [[key, search[key]]] : [],
      ),
    ) as Partial<Record<Key, string>>
}

export const salaryRoutes = [
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salaries',
    validateSearch: readListSearch,
    component: salariesPage,
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salaries/$month',
    validateSearch: readListSearch,
    component: salariesPage,
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salaries/staff/$staffId',
    validateSearch: readTexts('month', 'tab'),
    component: lazyPage(
      () => import('@/features/salaries/staff-salary-page'),
      'StaffSalaryPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salaries/staff/$staffId/parts',
    component: lazyPage(() => import('@/features/salaries/parts-page'), 'PartsPage'),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salaries/slips/$slipId',
    component: lazyPage(
      () => import('@/features/salaries/salary-slip-page'),
      'SalarySlipPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/staff-advances',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/salaries/staff-advances-page'),
      'StaffAdvancesPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/staff-advances/new',
    validateSearch: readTexts('staff', 'draft'),
    component: lazyPage(
      () => import('@/features/salaries/new-staff-advance-page'),
      'NewStaffAdvancePage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salary-adjustments',
    validateSearch: readListSearch,
    component: lazyPage(
      () => import('@/features/salaries/salary-adjustments-page'),
      'SalaryAdjustmentsPage',
    ),
  }),
  createRoute({
    getParentRoute: () => shellRoute,
    path: '/salary-adjustments/new',
    validateSearch: readTexts('staff', 'draft'),
    component: lazyPage(
      () => import('@/features/salaries/new-salary-adjustment-page'),
      'NewSalaryAdjustmentPage',
    ),
  }),
]

export const printSalariesRoute = createRoute({
  getParentRoute: () => signedInRoute,
  path: '/print/salaries/$month',
  validateSearch: readTexts('slip'),
  component: lazyPage(
    () => import('@/features/salaries/salary-slips-print-page'),
    'SalarySlipsPrintPage',
  ),
})
