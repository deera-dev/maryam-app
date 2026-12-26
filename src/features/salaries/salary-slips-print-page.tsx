import { useQuery } from '@tanstack/react-query'
import { useParams, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { a4Portrait, PaperSheet, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { getSlip, type SalarySlip } from './pay-requests'
import { formatMonth, monthInPath, readMonth, thisMonth } from './salary-month'
import { SalaryOnly } from './salary-only'
import { listSalaries } from './salary-requests'
import { SalarySlipPrint } from './salary-slip-print'

const texts = messages.salary
const slipsPerPage = 4

export function SalarySlipsPrintPage() {
  return (
    <SalaryOnly title={texts.slips}>
      <Slips />
    </SalaryOnly>
  )
}

function Slips() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const params: { month?: string } = useParams({ strict: false })
  const { slip }: { slip?: string } = useSearch({ strict: false })
  const month = readMonth(params.month) ?? thisMonth()
  const slips = useQuery({
    queryKey: ['salaries', 'prints', brand.id, month, slip],
    queryFn: async () => {
      const ids = slip
        ? [slip]
        : (
            await listSalaries(client, brand.id, month, { only_statuses: ['paid'] })
          ).flatMap(({ salary_payment_id: id }) => (id ? [id] : []))
      const found = await Promise.all(ids.map((id) => getSlip(client, id)))
      return found.filter((one): one is SalarySlip => one !== null && !one.voided_at)
    },
  })
  const back = slip ? (
    <BackLink to="/salaries/slips/$slipId" params={{ slipId: slip }}>
      {texts.slip}
    </BackLink>
  ) : (
    <BackLink to="/salaries/$month" params={{ month: monthInPath(month) }}>
      {formatMonth(month)}
    </BackLink>
  )

  if (!slips.data) {
    return slips.isError ? (
      <RetryPage error={slips.error} onRetry={() => slips.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (slips.data.length === 0) {
    return <ScreenMessage title={texts.slips} body={texts.noSlips} back={back} />
  }
  return (
    <PrintPage
      title={texts.slips}
      hint={texts.slipsPaper}
      printLabel={messages.payrollPrint.print}
      paper={a4Portrait}
      back={back}
    >
      {splitPages(slips.data, slipsPerPage).map((page, index) => (
        <PaperSheet
          key={page[0]?.id}
          paper={a4Portrait}
          label={`${texts.slips} ${index + 1}`}
          className="block"
        >
          <div className="grid grid-cols-2 grid-rows-[148.5mm_148.5mm]">
            {page.map((one) => (
              <SalarySlipPrint key={one.id} slip={one} />
            ))}
          </div>
        </PaperSheet>
      ))}
    </PrintPage>
  )
}
