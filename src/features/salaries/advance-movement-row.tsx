import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { type AdvanceMovement, voidAdvance } from './advance-requests'

const texts = messages.cashAdvance

type AdvanceMovementRowProps = { movement: AdvanceMovement; isHandled: boolean }

export function AdvanceMovementRow({ movement, isHandled }: AdvanceMovementRowProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const isVoided = movement.voided_at !== null
  const adds = movement.kind === 'advance' || movement.kind === 'opening'
  const canVoid =
    isHandled &&
    !isVoided &&
    movement.salary_payment_id === null &&
    (movement.kind !== 'write_off' || brand.is_owner)

  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full items-start justify-between gap-3">
        <span className="font-bold text-lg">
          {movement.salary_payment_id
            ? messages.staffAdvance.takenFromSalary
            : texts.kinds[movement.kind]}
        </span>
        <span className={cn('title shrink-0 text-xl', isVoided && 'line-through')}>
          {adds ? '+' : '-'} {formatRupiah(movement.amount)}
        </span>
      </div>
      <span className="break-words text-muted-foreground">
        {joinFacts([
          formatDay(movement.occurred_on),
          movement.document_number,
          movement.cash_account_name,
          movement.note,
          movement.recorded_by_name,
        ])}
      </span>
      {isVoided ? (
        <>
          <StatusBadge status="voided" />
          <span className="break-words text-muted-foreground">
            {messages.history.reason.replace('{reason}', movement.void_reason ?? '')}
          </span>
        </>
      ) : (
        <span>{texts.leftAfter.replace('{amount}', formatRupiah(movement.balance))}</span>
      )}
      {movement.salary_payment_id ? (
        <Button asChild variant="link" size="inline">
          <Link
            to="/salaries/slips/$slipId"
            params={{ slipId: movement.salary_payment_id }}
          >
            {movement.slip_number}
          </Link>
        </Button>
      ) : null}
      {canVoid ? (
        <VoidRecord
          name={`void-${movement.id}`}
          title={texts.void}
          body={messages.staffAdvance.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidAdvance(client, movement.id, reason)}
        />
      ) : null}
    </div>
  )
}
