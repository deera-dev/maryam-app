import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { describeError } from '@/shared/error-messages'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import {
  cancelFinishingRate,
  type FinishingRate,
  listFinishingRates,
} from './rate-requests'
import { listTasksInOrder } from './task-requests'

const texts = messages.finishingRate
const common = messages.wageRate

const scopeOf = ({ model_code }: FinishingRate) => model_code ?? texts.scopes.base
const amountOf = ({ amount }: FinishingRate) =>
  amount === null ? texts.followsBase : formatRupiah(amount)
const startOf = ({ is_upcoming, effective_from }: FinishingRate) =>
  joinFacts([
    common.since.replace('{date}', formatDay(effective_from)),
    is_upcoming && common.status.upcoming,
  ])

function CancelRate({ rate }: { rate: FinishingRate }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => cancelFinishingRate(client, rate.id),
    onSuccess: () => toast(common.cancelled),
    onError: (error) => toast(describeError(error)),
    onSettled: () => refreshRecords(queryClient),
  })
  if (!rate.is_upcoming) return null
  return (
    <Button
      variant="outline"
      size="sm"
      className="shrink-0 text-destructive"
      pending={cancel.isPending}
      onClick={() => cancel.mutate()}
    >
      {common.cancel}
    </Button>
  )
}

const rateTable: ListTable<FinishingRate, Database['public']['Enums']['amount_sort']> = {
  label: messages.finishingTask.name,
  sort: 'name',
  name: ({ task_name }) => task_name,
  detail: scopeOf,
  page: () => null,
  action: (rate) => <CancelRate rate={rate} />,
  columns: [
    {
      id: 'from',
      label: common.from,
      sort: 'newest',
      text: ({ effective_from }) => formatDay(effective_from),
    },
    {
      id: 'amount',
      label: `${common.amount} (Rp)`,
      sort: 'amount',
      amount: ({ amount }) => amount,
    },
  ],
}

export function RateList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const tasks = useQuery({
    queryKey: ['finishing_tasks', brand.id, 'rates'],
    queryFn: () => listTasksInOrder(client, brand.id),
  })

  return (
    <RecordRows
      label={texts.list}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        {
          id: 'scopes',
          label: texts.scope,
          options: toOptions(texts.scopes),
        },
        {
          id: 'tasks',
          label: messages.finishingTask.name,
          options: (tasks.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
        },
      ]}
      empty={texts.empty}
      queryKey={['finishing_rates', brand.id]}
      loadPage={(page) => listFinishingRates(client, brand.id, page)}
      table={rateTable}
    >
      {(rate) => (
        <div className={cn(rowClasses, 'hover:bg-transparent')}>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="break-words font-bold text-lg leading-tight">
              {rate.task_name}
            </span>
            <span className="break-words text-muted-foreground">
              {joinFacts([scopeOf(rate), startOf(rate)])}
            </span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-2">
            <span className="font-bold text-lg">{amountOf(rate)}</span>
            <CancelRate rate={rate} />
          </span>
        </div>
      )}
    </RecordRows>
  )
}
