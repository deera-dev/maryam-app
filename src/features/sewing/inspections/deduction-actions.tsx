import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { StatusBadge } from '@/shared/ui/status-badge'
import { type Decision, type Deduction, decideDeduction } from './inspection-requests'

const texts = messages.deduction
const looks = { pending: 'pending', deduct: 'done', waive: 'draft' } as const

export function DecisionBadge({ decision }: { decision: Decision }) {
  return <StatusBadge status={looks[decision]} label={texts.decisions[decision]} />
}

export function DeductionActions({ deduction }: { deduction: Deduction }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const deciding = useMutation({
    mutationFn: (decision: Decision) => decideDeduction(client, deduction.id, decision),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sewing_cards'] }),
        queryClient.invalidateQueries({ queryKey: ['waiting-work'] }),
      ]),
  })

  if (!brand.is_owner) return null
  return (
    <>
      <div className="flex flex-wrap gap-3 pt-1">
        {(['deduct', 'waive'] as const)
          .filter((decision) => decision !== deduction.decision)
          .map((decision) => (
            <Button
              key={decision}
              variant="outline"
              size="sm"
              pending={deciding.isPending && deciding.variables === decision}
              onClick={() => deciding.mutate(decision)}
            >
              {texts.actions[decision]}
            </Button>
          ))}
      </div>
      <FormError error={deciding.error} />
    </>
  )
}
