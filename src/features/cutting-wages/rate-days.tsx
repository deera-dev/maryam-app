import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { describeError } from '@/shared/error-messages'
import { formatDay, formatRupiah } from '@/shared/format'
import { EmptyList } from '@/shared/list/empty-list'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { CorrectRates } from './correct-rates'
import { cancelRates, listRateDays, type RateDay } from './rate-requests'

const texts = messages.wageRate
const badges = { upcoming: 'pending', current: 'done', past: 'draft' } as const

export function RateDays() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const days = useQuery({
    queryKey: ['cutting_rates', brand.id, 'days'],
    queryFn: () => listRateDays(client, brand.id),
  })

  if (days.data === undefined) {
    return days.isError ? (
      <RetryMessage error={days.error} onRetry={() => days.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (days.data.length === 0) return <EmptyList icon="coins">{texts.empty}</EmptyList>
  return (
    <ul aria-label={texts.days} className="panel w-full max-w-xl px-4">
      {days.data.map((day) => (
        <li
          key={day.effective_from}
          className="flex flex-col gap-3 border-b py-4 last:border-b-0"
        >
          <RatesOfDay day={day} />
        </li>
      ))}
    </ul>
  )
}

function RatesOfDay({ day }: { day: RateDay }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const cancel = useMutation({
    mutationFn: () => cancelRates(client, brand.id, day.effective_from),
    onSuccess: () => toast(texts.cancelled),
    onError: (error) => toast(describeError(error)),
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-lg">
          {texts.since.replace('{date}', formatDay(day.effective_from))}
        </span>
        <StatusBadge status={badges[day.status]} label={texts.status[day.status]} />
      </span>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
        {day.rates.map(({ spreads, amount }) => (
          <div key={spreads} className="contents">
            <dt className="text-muted-foreground">
              {messages.cuttingWage.spreads.replace('{amount}', String(spreads))}
            </dt>
            <dd className="text-right font-semibold">{formatRupiah(amount)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <CorrectRates day={day} />
        {day.status === 'upcoming' ? (
          <Button
            variant="outline"
            size="sm"
            className="text-destructive"
            pending={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            {texts.cancel}
          </Button>
        ) : null}
      </div>
    </>
  )
}
