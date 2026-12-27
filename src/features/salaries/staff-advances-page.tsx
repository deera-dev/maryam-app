import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import type { ListTable } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { type AdvanceRow, type AdvanceSort, listAdvances } from './advance-requests'
import { SalaryOnly } from './salary-only'

const texts = messages.staffAdvance
const shared = messages.cashAdvance

const statusFilter = {
  id: 'statuses' as const,
  label: messages.settings.statusLabel,
  options: toOptions(shared.statuses),
}

const dayFilter = {
  id: 'dates' as const,
  label: shared.lastMovedOn,
  options: [],
  isDates: true,
}

const personPage = ({ staff_id }: AdvanceRow) => ({
  to: '/salaries/staff/$staffId' as const,
  params: { staffId: staff_id },
  search: { tab: 'advances' },
})

const advanceTable: ListTable<AdvanceRow, AdvanceSort> = {
  label: messages.staff.title,
  sort: 'name',
  name: ({ staff_name }) => staff_name,
  badge: ({ balance }) =>
    balance === 0 ? <StatusBadge status="done" label={shared.statuses.settled} /> : null,
  page: personPage,
  columns: [
    {
      id: 'last-moved',
      label: shared.lastMovedOn,
      sort: 'newest',
      text: ({ last_moved_on }) => formatDay(last_moved_on),
      isNamed: true,
    },
    {
      id: 'balance',
      label: shared.leftInTable,
      sort: 'largest',
      amount: ({ balance }) => balance,
    },
  ],
}

export function StaffAdvancesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <SalaryOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="staff-advances"
        icon="wallet"
        title={texts.title}
        searchLabel={messages.staff.search}
        sorts={shared.sorts}
        filters={[statusFilter, dayFilter]}
        queryKey={['salaries', 'advances', brand.id]}
        loadPage={(page) => listAdvances(client, brand.id, page)}
        empty={shared.empty}
        table={advanceTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/staff-advances/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link {...personPage(row)} className={rowClasses}>
            <RecordRow
              name={row.staff_name}
              detail={shared.lastMoved.replace('{date}', formatDay(row.last_moved_on))}
              amount={{
                value: formatRupiah(row.balance),
                unit: row.balance === 0 ? shared.statuses.settled : shared.left,
              }}
            />
          </Link>
        )}
      </ListScreen>
    </SalaryOnly>
  )
}
