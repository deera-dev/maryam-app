import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { VoidRecord } from '@/shared/records/void-record'
import { StatusBadge } from '@/shared/ui/status-badge'
import { finishingStaff } from './finishing-roles'
import { type FinishingWork, voidWork, type WorkStatus } from './work-requests'

const texts = messages.finishingWork
const looks = {
  unpaid: 'pending',
  on_slip: 'inProgress',
  paid: 'done',
  voided: 'voided',
} as const

export function WorkStatusBadge({ status }: { status: WorkStatus }) {
  return <StatusBadge status={looks[status]} label={texts.statuses[status]} />
}

export function WorkActions({ work }: { work: FinishingWork }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  if (work.status !== 'unpaid' || !holdsRole(brand, finishingStaff)) return null
  return (
    <VoidRecord
      name={`void-${work.id}`}
      title={texts.void}
      body={texts.voidBody}
      ownVoidUntil={null}
      change={(reason) => voidWork(client, work.id, reason)}
    />
  )
}
