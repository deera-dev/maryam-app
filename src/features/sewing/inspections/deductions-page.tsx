import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { describeMaker } from '../maker-field'
import { sewingReaders } from '../sewing-roles'
import { type Decision, decideDeduction, listDeductions } from './inspection-requests'

const texts = messages.deduction
const looks = { pending: 'pending', deduct: 'done', waive: 'draft' } as const

type Deduction = Awaited<ReturnType<typeof listDeductions>>[number]

export function DeductionsPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <section className="flex flex-col gap-4 pb-6">
        <ScreenHeader title={texts.title} />
        <Tabs
          tabs={[
            {
              id: 'pending',
              label: texts.waiting,
              content: <DeductionList decisions={['pending']} />,
            },
            {
              id: 'decided',
              label: texts.decided,
              content: <DeductionList decisions={['deduct', 'waive']} />,
            },
          ]}
        />
      </section>
    </RoleOnly>
  )
}

function DeductionList({ decisions }: { decisions: Decision[] }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <RecordRows
        label={texts.title}
        empty={texts.empty}
        queryKey={['sewing_cards', 'deductions', brand.id, decisions.join()]}
        loadPage={(after_id) => listDeductions(client, brand.id, decisions, after_id)}
      >
        {(deduction) => <DeductionRow deduction={deduction} />}
      </RecordRows>
    </div>
  )
}

function DeductionRow({ deduction }: { deduction: Deduction }) {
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

  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-lg">
          {describeMaker(deduction.worker_code, deduction.worker_name)}
        </span>
        <StatusBadge
          status={looks[deduction.decision]}
          label={texts.decisions[deduction.decision]}
        />
      </div>
      <span className="title text-2xl">{formatRupiah(deduction.amount)}</span>
      <span className="break-words text-muted-foreground">
        {[
          `${deduction.quantity} pcs`,
          deduction.reasons,
          `${deduction.model_code} ${deduction.size_name}`,
          formatDay(deduction.inspected_on),
        ].join(' · ')}
      </span>
      <Button asChild variant="link" size="inline">
        <Link to="/sewing-cards/$cardId" params={{ cardId: deduction.sewing_card_id }}>
          {deduction.card_number}
        </Link>
      </Button>
      {brand.is_owner ? (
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
      ) : null}
      <FormError error={deciding.error} />
    </div>
  )
}
