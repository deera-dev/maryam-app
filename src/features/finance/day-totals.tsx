import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { AmountLine, AmountList } from '@/shared/records/amount-list'
import { RetryMessage } from '@/shared/retry-message'
import { getCashDays, type Period } from './cash-requests'

const texts = messages.cashBalance

export function DayTotals({ period }: { period: Period }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const days = useQuery({
    queryKey: ['cash', 'days', brand.id, period.from_day, period.until_day],
    queryFn: () => getCashDays(client, brand.id, period),
  })

  if (days.data === undefined) {
    return days.isError ? (
      <RetryMessage error={days.error} onRetry={() => days.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  return (
    <AmountList title={texts.days} empty={texts.noCategories}>
      {days.data.map(({ day, money_in, money_out, closing }) => (
        <AmountLine
          key={day}
          name={formatDay(day)}
          amount={formatRupiah(closing)}
          unit={texts.closing}
          detail={joinFacts([
            money_in !== 0 && texts.in.replace('{amount}', formatRupiah(money_in)),
            money_out !== 0 && texts.out.replace('{amount}', formatRupiah(-money_out)),
          ])}
          page={{ to: '/finance/balances', search: { day } }}
        />
      ))}
    </AmountList>
  )
}
