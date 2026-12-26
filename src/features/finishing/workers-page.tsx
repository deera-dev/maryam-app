import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { formatPieces } from '@/shared/stock/stock-lines'
import { finishingReaders } from './finishing-roles'
import { type FinishingWorker, listFinishingWorkers } from './worker-requests'

const texts = messages.finishingWorker
const filters = [
  { id: 'unpaid' as const, label: texts.pay, options: toOptions(texts.unpaid) },
]

const workerTable: ListTable<
  FinishingWorker,
  Database['public']['Enums']['amount_sort']
> = {
  label: messages.finishingWork.worker,
  sort: 'name',
  name: ({ code, name }) => `${code} · ${name}`,
  page: () => null,
  columns: [
    {
      id: 'last-day',
      label: texts.lastDay,
      sort: 'newest',
      text: ({ last_worked_on }) =>
        last_worked_on ? formatDay(last_worked_on) : texts.neverWorked,
    },
    { id: 'pieces', label: texts.pieces, amount: ({ unpaid_pieces }) => unpaid_pieces },
    {
      id: 'wage',
      label: texts.amountInTable,
      sort: 'amount',
      amount: ({ unpaid_wage }) => unpaid_wage,
    },
  ],
}

export function WorkersPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles={finishingReaders}>
      <ListScreen
        key={brand.id}
        screen="finishing-workers"
        icon="coins"
        title={texts.title}
        searchLabel={messages.worker.search}
        sorts={texts.sorts}
        filters={filters}
        queryKey={['finishing', 'workers', brand.id]}
        loadPage={(page) => listFinishingWorkers(client, brand.id, page)}
        empty={texts.empty}
        table={workerTable}
      >
        {({ code, name, unpaid_pieces, unpaid_wage, last_worked_on }) => (
          <div className="flex min-h-21 items-center justify-between gap-3 py-3">
            <span className="flex min-w-0 flex-col gap-1">
              <span className="break-words font-bold text-lg leading-tight">
                {code} · {name}
              </span>
              <span className="break-words text-muted-foreground">
                {last_worked_on
                  ? joinFacts([formatPieces(unpaid_pieces), formatDay(last_worked_on)])
                  : texts.neverWorked}
              </span>
            </span>
            <span className="title shrink-0 text-xl">{formatRupiah(unpaid_wage)}</span>
          </div>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
