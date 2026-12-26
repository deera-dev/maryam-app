import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { AmountLine, AmountList } from '@/shared/records/amount-list'
import { RetryMessage } from '@/shared/retry-message'
import { getCashByCategory, type Period } from './cash-requests'

const texts = messages.cashBalance

export function CategoryTotals({ period }: { period: Period }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { from_day, until_day } = period
  const totals = useQuery({
    queryKey: ['cash', 'by-category', brand.id, from_day, until_day],
    queryFn: () => getCashByCategory(client, brand.id, period),
  })

  if (totals.data === undefined) {
    return totals.isError ? (
      <RetryMessage error={totals.error} onRetry={() => totals.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  return (
    <AmountList title={texts.categories} empty={texts.noCategories}>
      {totals.data.map((total) => (
        <AmountLine
          key={total.cash_category_id}
          name={total.name}
          amount={formatRupiah(total.money_in + total.money_out)}
          detail={joinFacts([
            total.money_in !== 0 &&
              texts.in.replace('{amount}', formatRupiah(total.money_in)),
            total.money_out !== 0 &&
              texts.out.replace('{amount}', formatRupiah(-total.money_out)),
            total.is_business_expense && texts.expense,
          ])}
          page={{
            to: '/finance',
            search: { q: total.name, dates: `${from_day}..${until_day}` },
          }}
        />
      ))}
    </AmountList>
  )
}
