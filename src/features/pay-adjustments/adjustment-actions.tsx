import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import {
  type Adjustment,
  type AdjustmentStatus,
  voidAdjustment,
} from './adjustment-requests'

const texts = messages.payAdjustment
const looks = { waiting: 'pending', used: 'done', voided: 'voided' } as const

export function AdjustmentStatusBadge({ status }: { status: AdjustmentStatus }) {
  return <StatusBadge status={looks[status]} label={texts.statuses[status]} />
}

export function AdjustmentActions({ adjustment }: { adjustment: Adjustment }) {
  const client = useClient()
  return (
    <>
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
      {adjustment.status === 'waiting' ? (
        <VoidRecord
          name={`void-${adjustment.id}`}
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidAdjustment(client, adjustment.id, reason)}
        />
      ) : null}
    </>
  )
}
