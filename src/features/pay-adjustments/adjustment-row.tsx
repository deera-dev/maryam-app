import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { AdjustmentActions, AdjustmentStatusBadge } from './adjustment-actions'
import type { Adjustment } from './adjustment-requests'

export function AdjustmentRow({ adjustment }: { adjustment: Adjustment }) {
  const { status, direction, amount, void_reason } = adjustment

  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0 break-words font-bold text-lg">
          {adjustment.worker_code} · {adjustment.worker_name}
        </span>
        <span className="title shrink-0 text-xl">
          {direction === 'addition' ? '+' : '-'} {formatRupiah(amount)}
        </span>
      </div>
      <span className="break-words">
        {joinFacts([adjustment.kind_name, adjustment.reason])}
      </span>
      <span className="break-words text-muted-foreground">
        {[formatDay(adjustment.occurred_on), adjustment.recorded_by_name]
          .filter(Boolean)
          .join(' · ')}
      </span>
      <AdjustmentStatusBadge status={status} />
      {void_reason ? (
        <span className="break-words text-muted-foreground">
          {messages.history.reason.replace('{reason}', void_reason)}
        </span>
      ) : null}
      <AdjustmentActions adjustment={adjustment} />
    </div>
  )
}
