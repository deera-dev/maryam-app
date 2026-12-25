import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import {
  type AdjustmentStatus,
  type Direction,
  listAdjustments,
} from './adjustment-requests'
import { adjustmentStaff } from './adjustment-roles'
import { AdjustmentRow } from './adjustment-row'
import { adjustmentTable } from './adjustment-table'

const texts = messages.payAdjustment

const filters = [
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

export function AdjustmentsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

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
        loadPage={({ search, after_id, page_size, chosen }) =>
          listAdjustments(client, brand.id, {
            search,
            after_id,
            page_size,
            directions: chosen.directions as Direction[],
            statuses: chosen.statuses as AdjustmentStatus[],
          })
        }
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
