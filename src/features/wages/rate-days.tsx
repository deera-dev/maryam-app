import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { describeError } from '@/shared/error-messages'
import { formatDay, formatRupiah } from '@/shared/format'
import { DownloadList } from '@/shared/list/download-list'
import { EmptyList } from '@/shared/list/empty-list'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { CorrectRates } from './correct-rates'
import { rateFileRows } from './rate-file'
import { cancelRates, listRates, type RateOwner, ratesKey } from './rate-requests'
import { wageLevels } from './rates-form'

const texts = messages.wageRate
const badges = { upcoming: 'pending', current: 'done', past: 'draft' } as const

export function RateDays({ owner }: { owner: RateOwner }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const rates = useQuery({
    queryKey: ratesKey(owner),
    queryFn: () => listRates(client, owner),
  })
  const cancel = useMutation({
    mutationFn: (day: string) => cancelRates(client, owner, day),
    onSuccess: () => toast(texts.cancelled),
    onError: (error) => toast(describeError(error)),
    onSettled: () => refreshRecords(queryClient),
  })

  if (rates.data === undefined) {
    return rates.isError ? (
      <RetryMessage error={rates.error} onRetry={() => rates.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (rates.data.length === 0) return <EmptyList icon="coins">{texts.empty}</EmptyList>
  return (
    <div className="flex flex-col items-start gap-4">
      <DownloadList
        file={{
          name: owner.workshopId ? 'harga-tempat-jahit' : 'upah-jahit',
          toRows: rateFileRows,
        }}
        loadRows={() => listRates(client, owner)}
      />
      <ul aria-label={texts.days} className="panel w-full max-w-xl px-4">
        {rates.data.map((rate) => (
          <li
            key={rate.effective_from}
            className="flex flex-col gap-3 border-b py-4 last:border-b-0"
          >
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-lg">
                {texts.since.replace('{date}', formatDay(rate.effective_from))}
              </span>
              <StatusBadge
                status={badges[rate.status]}
                label={texts.status[rate.status]}
              />
            </span>
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
              {wageLevels.map((level) => (
                <div key={level} className="contents">
                  <dt className="text-muted-foreground">{texts.levels[level]}</dt>
                  <dd className="text-right font-semibold">
                    {formatRupiah(rate[level])}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2">
              <CorrectRates owner={owner} rate={rate} />
              {rate.status === 'upcoming' ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  pending={cancel.isPending}
                  onClick={() => cancel.mutate(rate.effective_from)}
                >
                  {texts.cancel}
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
