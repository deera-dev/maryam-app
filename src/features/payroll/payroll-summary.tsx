import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { TotalPanel } from '@/shared/ui/total-panel'
import { BroughtNote } from './brought-note'
import { LockWages } from './lock-wages'
import { PayWages } from './pay-wages'
import { listPayroll } from './payroll-requests'
import { payrollStaff } from './payroll-roles'
import { PlanRepayments } from './plan-repayments'
import { splitTransfers } from './split-transfers'
import { WeekReports } from './week-reports'

const texts = messages.payroll

export function PayrollSummary({ payday }: { payday: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const lines = useQuery({
    queryKey: ['payroll', 'summary', brand.id, payday],
    queryFn: () => listPayroll(client, brand.id, payday),
  })
  if (!lines.data || lines.data.length === 0) return null

  const open = lines.data.filter(({ status }) => status === 'open')
  const unpaid = lines.data.filter(({ status }) => status === 'unpaid')

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <TotalPanel
        label={texts.total.replace('{amount}', formatNumber(lines.data.length))}
        total={formatRupiah(splitTransfers(lines.data).paid)}
      />
      <BroughtNote lines={lines.data} />
      {open.length > 0 && holdsRole(brand, payrollStaff) ? (
        <>
          <PlanRepayments payday={payday} lines={open} />
          <LockWages payday={payday} lines={open} />
        </>
      ) : null}
      {unpaid.length > 0 ? <PayWages lines={unpaid} /> : null}
      <WeekReports payday={payday} lines={lines.data} />
    </div>
  )
}
