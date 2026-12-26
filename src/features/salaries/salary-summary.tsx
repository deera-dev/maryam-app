import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { PayDay } from './pay-day'
import { PaySalaries } from './pay-salaries'
import { monthInPath, thisMonth } from './salary-month'
import { listSalaries } from './salary-requests'

const texts = messages.salary

export function SalarySummary({ month }: { month: string }) {
  const client = useClient()
  const current = useCurrentStaff()
  const { brand } = current
  const lines = useQuery({
    queryKey: ['salaries', 'summary', brand.id, month],
    queryFn: () => listSalaries(client, brand.id, month),
  })
  if (!lines.data) return null

  const paid = lines.data.filter(({ status }) => status === 'paid')
  const unpaid = lines.data.filter(({ status }) => status === 'unpaid')
  const payable = unpaid.filter(({ staff_id }) => handlesSalaryOf(current, staff_id))
  const due = [...paid, ...unpaid]

  return (
    <div className="flex max-w-xl flex-col gap-4">
      {due.length > 0 ? (
        <TotalPanel
          label={texts.total.replace('{people}', formatNumber(due.length))}
          total={formatRupiah(due.reduce((sum, { amount }) => sum + amount, 0))}
        />
      ) : null}
      {payable.length > 0 && month <= thisMonth() ? (
        <PaySalaries lines={payable} month={month} />
      ) : null}
      <div className="flex flex-wrap gap-3">
        {paid.length > 0 ? (
          <Button asChild variant="outline">
            <Link to="/print/salaries/$month" params={{ month: monthInPath(month) }}>
              {texts.printSlips}
            </Link>
          </Button>
        ) : null}
        <PayDay />
      </div>
    </div>
  )
}
