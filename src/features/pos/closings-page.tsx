import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listClosings } from './closing-requests'
import { describeDifference } from './closing-rules'
import { ClosingStatus } from './closing-status'
import { closingTable } from './closing-table'
import { saleReaders, saleStaff } from './sale-roles'
import { useSaleFilters } from './use-sale-filters'

const texts = messages.cashClosing

export function ClosingsPage() {
  return (
    <RoleOnly title={texts.history} roles={saleReaders}>
      <ClosingList />
    </RoleOnly>
  )
}

function ClosingList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useSaleFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="closings"
      icon="clipboard"
      title={texts.history}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        ...filters,
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
      ]}
      queryKey={['sales', 'closings', brand.id]}
      loadPage={(page) => listClosings(client, brand.id, page)}
      empty={texts.empty}
      table={closingTable}
      action={
        holdsRole(brand, saleStaff) ? (
          <Button asChild className="sm:self-start">
            <Link to="/cash-closings/new">
              <Plus aria-hidden className="size-5" />
              {texts.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {(row) => (
        <Link
          to="/cash-closings/$closingId"
          params={{ closingId: row.id }}
          className={rowClasses}
        >
          <RecordRow
            name={describeDifference(row.difference)}
            detail={joinFacts([
              row.location_name,
              formatDayAndTime(row.created_at),
              row.created_by_name,
              row.note,
            ])}
            badge={
              row.status === 'even' ? undefined : <ClosingStatus status={row.status} />
            }
          />
        </Link>
      )}
    </ListScreen>
  )
}
