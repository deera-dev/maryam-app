import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { WorkActions, WorkStatusBadge } from './work-actions'
import type { FinishingWork, WorkSort } from './work-requests'

const texts = messages.finishingWork

export function WorkRow({ work, namesModel }: WorkRowProps) {
  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0 break-words font-bold text-lg">
          {joinFacts([namesModel && work.model_code, work.task_name])}
        </span>
        <span className="title shrink-0 text-xl">{formatRupiah(work.amount)}</span>
      </div>
      <span className="break-words">
        {joinFacts([work.worker_code, work.worker_name, formatPieces(work.quantity)])}
      </span>
      <span className="break-words text-muted-foreground">
        {joinFacts([
          formatDay(work.worked_on),
          work.recorded_by_name,
          work.slip_number,
          work.note,
        ])}
      </span>
      <WorkStatusBadge status={work.status} />
      {work.void_reason ? (
        <span className="break-words text-muted-foreground">
          {messages.history.reason.replace('{reason}', work.void_reason)}
        </span>
      ) : null}
      <WorkActions work={work} />
    </div>
  )
}

type WorkRowProps = { work: FinishingWork; namesModel: boolean }

export const workTable: ListTable<FinishingWork, WorkSort> = {
  label: messages.cutting.code,
  sort: 'code',
  name: ({ model_code }) => model_code,
  detail: ({ task_name }) => task_name,
  badge: ({ status }) => <WorkStatusBadge status={status} />,
  page: ({ product_model_id }) => ({
    to: '/finishing/$modelId',
    params: { modelId: product_model_id },
  }),
  action: (work) => <WorkActions work={work} />,
  columns: [
    {
      id: 'worker',
      label: texts.worker,
      text: ({ worker_code, worker_name }) => `${worker_code} · ${worker_name}`,
      hasOwnLine: true,
    },
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ worked_on }) => formatDay(worked_on),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ recorded_by_name }) => recorded_by_name,
    },
    {
      id: 'slip',
      label: messages.settings.documentNames.payment_slip,
      text: ({ slip_number }) => slip_number,
    },
    { id: 'note', label: messages.purchase.noteShort, text: ({ note }) => note },
    {
      id: 'void-reason',
      label: messages.payAdjustment.voidReason,
      text: ({ void_reason }) => void_reason,
      isNamed: true,
    },
    {
      id: 'quantity',
      label: messages.sewingCard.pieces,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
    },
    { id: 'amount', label: texts.wageInTable, amount: ({ amount }) => amount },
  ],
}
