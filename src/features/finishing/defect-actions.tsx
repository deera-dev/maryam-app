import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { StatusBadge } from '@/shared/ui/status-badge'
import {
  type DefectStatus,
  type FinishingDefect,
  returnRepair,
  voidDefect,
} from './defect-requests'
import { finishingStaff } from './finishing-roles'

const texts = messages.finishingDefect
const looks = {
  in_repair: 'inProgress',
  returned: 'done',
  rejected: 'pending',
  voided: 'voided',
} as const

export function DefectStatusBadge({ status }: { status: DefectStatus }) {
  return <StatusBadge status={looks[status]} label={texts.statuses[status]} />
}

export function DefectActions({ defect }: { defect: FinishingDefect }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const returning = useMutation({
    mutationFn: () => returnRepair(client, defect.id),
    onSettled: () => refreshRecords(queryClient),
  })

  if (defect.status === 'voided' || !holdsRole(brand, finishingStaff)) return null
  return (
    <>
      <div className="flex flex-wrap gap-3">
        {defect.status === 'in_repair' ? (
          <Button pending={returning.isPending} onClick={() => returning.mutate()}>
            {texts.returned}
          </Button>
        ) : null}
        <VoidRecord
          name={`void-${defect.id}`}
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={null}
          change={(reason) => voidDefect(client, defect.id, reason)}
        />
      </div>
      <FormError error={returning.error} />
    </>
  )
}
