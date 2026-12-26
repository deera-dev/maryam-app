import { useSearch } from '@tanstack/react-router'
import { formatRupiah } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { TotalPanel } from '@/shared/ui/total-panel'
import { AccountSummary } from './account-summary'
import { CategoryTotals } from './category-totals'
import { DayTotals } from './day-totals'
import { daysOf, describePeriod, openPeriod, type PeriodSearch } from './period'
import { PeriodBar } from './period-bar'
import { sumOf, useBalances } from './use-balances'

const texts = messages.cashBalance

export function BalancesPage() {
  return (
    <RoleOnly title={texts.title} roles="money">
      <Balances />
    </RoleOnly>
  )
}

function Balances() {
  const { step, at } = openPeriod(useSearch({ strict: false }) as PeriodSearch)
  const period = daysOf(step, at)
  const balances = useBalances(period)

  return (
    <section className="flex flex-col gap-6 pb-6">
      <ScreenHeader title={texts.title} />
      <PeriodBar step={step} at={at} />
      {balances.data ? (
        <>
          <div className="max-w-xl">
            <TotalPanel
              label={texts.totalAt.replace('{date}', describePeriod(step, at))}
              total={formatRupiah(sumOf(balances.data, ({ closing }) => closing))}
            />
          </div>
          <AccountSummary accounts={balances.data} />
          <CategoryTotals period={period} />
          {step === 'month' ? <DayTotals period={period} /> : null}
        </>
      ) : balances.isError ? (
        <RetryPage error={balances.error} onRetry={() => balances.refetch()} />
      ) : (
        <LoadingPage />
      )}
    </section>
  )
}
