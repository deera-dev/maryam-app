import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { AdjustmentRow, adjustmentTable } from './adjustment-list'
import { listAdjustments } from './adjustment-requests'
import { SalaryOnly } from './salary-only'

const texts = messages.salaryAdjustment

const filters = [
  {
    id: 'dates' as const,
    label: messages.payAdjustment.day,
    options: [],
    isDates: true,
  },
  {
    id: 'directions' as const,
    label: texts.direction,
    options: toOptions(texts.directions),
  },
  {
    id: 'statuses' as const,
    label: messages.settings.statusLabel,
    options: toOptions(texts.statuses),
  },
]

export function SalaryAdjustmentsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <SalaryOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="salary-adjustments"
        icon="receipt"
        title={texts.title}
        searchLabel={texts.search}
        sorts={messages.payAdjustment.sorts}
        filters={filters}
        queryKey={['salaries', 'adjustments', brand.id]}
        loadPage={(page) => listAdjustments(client, brand.id, page)}
        empty={messages.payAdjustment.empty}
        table={adjustmentTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/salary-adjustments/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(adjustment) => <AdjustmentRow adjustment={adjustment} />}
      </ListScreen>
    </SalaryOnly>
  )
}
