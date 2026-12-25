import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { sewingReaders } from '../sewing-roles'
import { DeductionRow } from './deduction-row'
import { deductionTable } from './deduction-table'
import { type Decision, listDeductions } from './inspection-requests'

const texts = messages.deduction
const { deduct, waive } = texts.decisions
const decisionFilter = {
  id: 'decisions' as const,
  label: texts.decision,
  options: toOptions({ deduct, waive }),
}
const dateFilter = {
  id: 'dates' as const,
  label: messages.inspection.day,
  options: [],
  isDates: true,
}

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
              content: <DeductionList decisions={['deduct', 'waive']} canChoose />,
            },
          ]}
        />
      </section>
    </RoleOnly>
  )
}

type DeductionListProps = { decisions: Decision[]; canChoose?: boolean }

function DeductionList({ decisions, canChoose = false }: DeductionListProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={texts.title}
      searchLabel={messages.sewingCard.search}
      sorts={texts.sorts}
      filters={canChoose ? [decisionFilter, dateFilter] : [dateFilter]}
      empty={texts.empty}
      table={deductionTable}
      queryKey={['sewing_cards', 'deductions', brand.id, decisions.join()]}
      loadPage={(page) => listDeductions(client, brand.id, decisions, page)}
    >
      {(deduction) => <DeductionRow deduction={deduction} />}
    </RecordRows>
  )
}
