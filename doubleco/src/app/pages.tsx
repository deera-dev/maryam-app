import { getRouteApi, Outlet } from '@tanstack/react-router'
import { useMe } from '@/features/auth/api/queries'
import { TailorLedgerPage } from '@/features/cash-advances/components/TailorLedgerPage'
import { PayrollPage } from '@/features/payroll/components/PayrollPage'
import { saturdayOf } from '@/features/payroll/lib/dates'
import { DepositRecapPrint } from '@/features/reports/DepositRecapPrint'
import { TailorBookPrint } from '@/features/reports/TailorBookPrint'
import { ThpPrint } from '@/features/reports/ThpPrint'
import { SewingCardPrint } from '@/features/sewing-cards/components/SewingCardPrint'
import { parseCardNumbers } from '@/features/sewing-cards/lib/status'
import { AppShell } from '@/features/shell/components/AppShell'
import { HomeDashboard } from '@/features/shell/components/HomeDashboard'
import { useWorkOrder } from '@/features/work-orders/api/queries'
import { WorkOrderDetail } from '@/features/work-orders/components/WorkOrderDetail'
import { WorkOrderForm } from '@/features/work-orders/components/WorkOrderForm'
import { WorkOrderPrint } from '@/features/work-orders/components/WorkOrderPrint'
import { ListSkeleton } from '@/shared/components/ListSkeleton'
import { describeError } from '@/shared/lib/error-messages'
import { todayIsoDate } from '@/shared/lib/format'
import { toAppError } from '@/shared/types/errors'

export function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}

export function HomePage() {
  const me = useMe()
  return <HomeDashboard displayName={me.data?.displayName ?? ''} now={new Date()} />
}

const payrollRoute = getRouteApi('/app/gajian')
export function PayrollRoutePage() {
  return <PayrollPage payOn={payrollRoute.useSearch().sabtu ?? null} />
}

const ledgerRoute = getRouteApi('/app/kasbon/$tailorId')
export function LedgerPage() {
  return <TailorLedgerPage tailorId={ledgerRoute.useParams().tailorId} />
}

export const NewWorkOrderPage = () => <WorkOrderForm workOrder={null} />

const orderRoute = getRouteApi('/app/work-order/$id')
export function WorkOrderPage() {
  return <WorkOrderDetail id={orderRoute.useParams().id} />
}

const editRoute = getRouteApi('/app/work-order/$id/ubah')
export function EditWorkOrderPage() {
  const workOrder = useWorkOrder(editRoute.useParams().id)

  if (workOrder.isPending) return <ListSkeleton rows={4} />
  if (workOrder.isError) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {describeError(toAppError(workOrder.error))}
      </p>
    )
  }
  return <WorkOrderForm workOrder={workOrder.data} />
}

const cardPrintRoute = getRouteApi('/cetak/kartu-jahit')
export function CardPrintPage() {
  return <SewingCardPrint numbers={parseCardNumbers(cardPrintRoute.useSearch().nomor)} />
}

const recapRoute = getRouteApi('/cetak/rekap-setoran')
export function DepositRecapPage() {
  const { sabtu } = recapRoute.useSearch()
  return <DepositRecapPrint payOn={sabtu ?? saturdayOf(todayIsoDate())} />
}

const bookRoute = getRouteApi('/cetak/rekap-penjahit')
export function TailorBookPage() {
  const { penjahit, dari, sampai } = bookRoute.useSearch()
  const today = todayIsoDate()
  return (
    <TailorBookPrint
      tailorId={penjahit ?? null}
      from={dari ?? `${today.slice(0, 4)}-01-01`}
      to={sampai ?? saturdayOf(today)}
    />
  )
}

const thpRoute = getRouteApi('/cetak/thp/$id')
export function ThpPage() {
  return <ThpPrint workOrderId={thpRoute.useParams().id} />
}

const orderPrintRoute = getRouteApi('/cetak/wo/$id')
export function WorkOrderPrintPage() {
  return <WorkOrderPrint id={orderPrintRoute.useParams().id} />
}
