import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { type Adjustment, voidAdjustment } from './adjustment-requests'

const texts = messages.payAdjustment
const looks = { waiting: 'pending', used: 'done', voided: 'voided' } as const

export function AdjustmentRow({ adjustment }: { adjustment: Adjustment }) {
  const client = useClient()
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
      <span className="break-words">{adjustment.reason}</span>
      <span className="break-words text-muted-foreground">
        {[formatDay(adjustment.occurred_on), adjustment.recorded_by_name]
          .filter(Boolean)
          .join(' · ')}
      </span>
      <StatusBadge status={looks[status]} label={texts.statuses[status]} />
      {void_reason ? (
        <span className="break-words text-muted-foreground">
          {messages.history.reason.replace('{reason}', void_reason)}
        </span>
      ) : null}
      {adjustment.wage_payment_id ? (
        <Button asChild variant="link" size="inline">
          <Link
            to="/payroll/slips/$slipId"
            params={{ slipId: adjustment.wage_payment_id }}
          >
            {adjustment.slip_number}
          </Link>
        </Button>
      ) : null}
      {status === 'waiting' ? (
        <VoidRecord
          name={`void-${adjustment.id}`}
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidAdjustment(client, adjustment.id, reason)}
        />
      ) : null}
    </div>
  )
}
