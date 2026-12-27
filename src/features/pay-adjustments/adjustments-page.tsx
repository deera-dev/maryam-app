import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useAdjustmentFilters } from '@/shared/adjustments/adjustment-filters'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listAdjustments } from './adjustment-requests'
import { adjustmentStaff } from './adjustment-roles'
import { AdjustmentRow } from './adjustment-row'
import { adjustmentTable } from './adjustment-table'

const texts = messages.payAdjustment

export function AdjustmentsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useAdjustmentFilters(texts, false)

  return (
    <RoleOnly title={texts.title} roles={adjustmentStaff}>
      <ListScreen
        key={brand.id}
        screen="pay-adjustments"
        icon="coins"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={filters}
        queryKey={['pay_adjustments', brand.id]}
        loadPage={(page) => listAdjustments(client, brand.id, page)}
        empty={texts.empty}
        table={adjustmentTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/pay-adjustments/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(adjustment) => <AdjustmentRow adjustment={adjustment} />}
      </ListScreen>
    </RoleOnly>
  )
}
