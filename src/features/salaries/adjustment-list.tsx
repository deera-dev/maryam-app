import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import {
  type Adjustment,
  type AdjustmentSort,
  voidAdjustment,
} from './adjustment-requests'

const texts = messages.salaryAdjustment
const shared = messages.payAdjustment
const looks = { waiting: 'pending', used: 'done', voided: 'voided' } as const

function AdjustmentStatusBadge({ status }: Pick<Adjustment, 'status'>) {
  return <StatusBadge status={looks[status]} label={texts.statuses[status]} />
}

function AdjustmentActions({ adjustment }: { adjustment: Adjustment }) {
  const client = useClient()
  const isHandled = handlesSalaryOf(useCurrentStaff(), adjustment.staff_id)
  return (
    <>
      {adjustment.salary_payment_id ? (
        <Button asChild variant="link" size="inline">
          <Link
            to="/salaries/slips/$slipId"
            params={{ slipId: adjustment.salary_payment_id }}
          >
            {adjustment.slip_number}
          </Link>
        </Button>
      ) : null}
      {isHandled && adjustment.status === 'waiting' ? (
        <VoidRecord
          name={`void-${adjustment.id}`}
          title={shared.void}
          body={shared.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidAdjustment(client, adjustment.id, reason)}
        />
      ) : null}
    </>
  )
}

export function AdjustmentRow({ adjustment }: { adjustment: Adjustment }) {
  const { direction, amount, void_reason } = adjustment
  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0 break-words font-bold text-lg">
          {adjustment.staff_name}
        </span>
        <span className="title shrink-0 text-xl">
          {direction === 'addition' ? '+' : '-'} {formatRupiah(amount)}
        </span>
      </div>
      <span className="break-words">
        {joinFacts([adjustment.kind_name, adjustment.reason])}
      </span>
      <span className="break-words text-muted-foreground">
        {joinFacts([formatDay(adjustment.occurred_on), adjustment.recorded_by_name])}
      </span>
      <AdjustmentStatusBadge status={adjustment.status} />
      {void_reason ? (
        <span className="break-words text-muted-foreground">
          {messages.history.reason.replace('{reason}', void_reason)}
        </span>
      ) : null}
      <AdjustmentActions adjustment={adjustment} />
    </div>
  )
}

export const adjustmentTable: ListTable<Adjustment, AdjustmentSort> = {
  label: messages.staff.title,
  sort: 'name',
  name: ({ staff_name }) => staff_name,
  badge: ({ status }) => <AdjustmentStatusBadge status={status} />,
  page: () => null,
  action: (adjustment) => <AdjustmentActions adjustment={adjustment} />,
  columns: [
    {
      id: 'kind',
      label: shared.kind,
      text: ({ kind_name }) => kind_name,
    },
    {
      id: 'reason',
      label: shared.reason,
      text: ({ reason }) => reason,
      hasOwnLine: true,
    },
    {
      id: 'day',
      label: shared.day,
      sort: 'newest',
      text: ({ occurred_on }) => formatDay(occurred_on),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ recorded_by_name }) => recorded_by_name,
    },
    {
      id: 'void-reason',
      label: shared.voidReason,
      text: ({ void_reason }) => void_reason,
      isNamed: true,
    },
    {
      id: 'amount',
      label: shared.amountInTable,
      sort: 'amount',
      amount: ({ direction, amount }) => (direction === 'addition' ? amount : -amount),
      isSigned: true,
    },
  ],
}
