import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { requireSession, requireVisitor } from '@/app/guards'
import { LoginPage } from '@/app/LoginPage'
import * as pages from '@/app/pages'
import { FailedPage, MissingPage, RootLayout } from '@/app/RootLayout'
import { CashAdvancesPage } from '@/features/cash-advances/components/CashAdvancesPage'
import { EmployeesPage } from '@/features/employees/components/EmployeesPage'
import { MasterDataPage } from '@/features/master-data/components/MasterDataPage'
import { isSaturday } from '@/features/payroll/lib/dates'
import { CalibrationPage } from '@/features/print-settings/CalibrationPage'
import { ReportsPage } from '@/features/reports/ReportsPage'
import { ScanPage } from '@/features/scan/components/ScanPage'
import { CuttingBoardPage } from '@/features/sewing-cards/components/CuttingBoardPage'
import { WorkOrdersPage } from '@/features/work-orders/components/WorkOrdersPage'

type Search = Record<string, unknown>

const matching = (value: unknown, pattern: RegExp) =>
  typeof value === 'string' && pattern.test(value) ? value : undefined
const day = (value: unknown) => matching(value, /^\d{4}-\d{2}-\d{2}$/)
const readSaturday = (search: Search): { sabtu?: string } => {
  const saturday = day(search.sabtu)
  return saturday && isSaturday(saturday) ? { sabtu: saturday } : {}
}

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: MissingPage,
  errorComponent: FailedPage,
})
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'login',
  beforeLoad: requireVisitor,
  component: LoginPage,
})
const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: requireSession,
  component: pages.AppLayout,
})
const inApp = { getParentRoute: () => appRoute }
const printRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'cetak',
  beforeLoad: requireSession,
})
const onPaper = { getParentRoute: () => printRoute }

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([
    createRoute({ ...inApp, path: '/', component: pages.HomePage }),
    createRoute({ ...inApp, path: 'scan', component: ScanPage }),
    createRoute({ ...inApp, path: 'kartu-jahit', component: CuttingBoardPage }),
    createRoute({ ...inApp, path: 'karyawan', component: EmployeesPage }),
    createRoute({ ...inApp, path: 'master-data', component: MasterDataPage }),
    createRoute({ ...inApp, path: 'laporan', component: ReportsPage }),
    createRoute({
      ...inApp,
      path: 'gajian',
      validateSearch: readSaturday,
      component: pages.PayrollRoutePage,
    }),
    createRoute({ ...inApp, path: 'kasbon', component: CashAdvancesPage }),
    createRoute({ ...inApp, path: 'kasbon/$tailorId', component: pages.LedgerPage }),
    createRoute({ ...inApp, path: 'work-order', component: WorkOrdersPage }),
    createRoute({ ...inApp, path: 'work-order/baru', component: pages.NewWorkOrderPage }),
    createRoute({ ...inApp, path: 'work-order/$id', component: pages.WorkOrderPage }),
    createRoute({
      ...inApp,
      path: 'work-order/$id/ubah',
      component: pages.EditWorkOrderPage,
    }),
  ]),
  printRoute.addChildren([
    createRoute({ ...onPaper, path: 'kalibrasi', component: CalibrationPage }),
    createRoute({
      ...onPaper,
      path: 'kartu-jahit',
      validateSearch: (search: Search) => ({
        nomor: typeof search.nomor === 'string' ? search.nomor : '',
      }),
      component: pages.CardPrintPage,
    }),
    createRoute({
      ...onPaper,
      path: 'rekap-setoran',
      validateSearch: readSaturday,
      component: pages.DepositRecapPage,
    }),
    createRoute({
      ...onPaper,
      path: 'rekap-penjahit',
      validateSearch: (
        search: Search,
      ): { penjahit?: string; dari?: string; sampai?: string } => ({
        penjahit: matching(search.penjahit, /^[0-9a-f-]{36}$/),
        dari: day(search.dari),
        sampai: day(search.sampai),
      }),
      component: pages.TailorBookPage,
    }),
    createRoute({ ...onPaper, path: 'thp/$id', component: pages.ThpPage }),
    createRoute({ ...onPaper, path: 'wo/$id', component: pages.WorkOrderPrintPage }),
  ]),
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
