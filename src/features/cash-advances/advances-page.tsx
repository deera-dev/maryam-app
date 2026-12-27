import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { type AdvanceStatus, listAdvances } from './advance-requests'
import { advanceReaders, advanceStaff } from './advance-roles'
import { advanceTable } from './advance-table'

const texts = messages.cashAdvance

const statusFilter = {
  id: 'statuses' as const,
  label: messages.settings.statusLabel,
  options: toOptions(texts.statuses),
}

const dayFilter = {
  id: 'dates' as const,
  label: texts.lastMovedOn,
  options: [],
  isDates: true,
}

export function AdvancesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles={advanceReaders}>
      <ListScreen
        key={brand.id}
        screen="cash-advances"
        icon="wallet"
        title={texts.title}
        searchLabel={messages.worker.search}
        sorts={texts.sorts}
        filters={[statusFilter, dayFilter]}
        queryKey={['cash_advances', brand.id]}
        loadPage={({ chosen, ...page }) =>
          listAdvances(client, brand.id, {
            ...page,
            statuses: chosen.statuses as AdvanceStatus[],
            dates: chosen.dates,
          })
        }
        empty={texts.empty}
        table={advanceTable}
        action={
          holdsRole(brand, advanceStaff) ? (
            <Button asChild className="sm:self-start">
              <Link to="/cash-advances/new">
                <Plus aria-hidden className="size-5" />
                {texts.add}
              </Link>
            </Button>
          ) : null
        }
      >
        {(row) => (
          <Link
            to="/cash-advances/$workerId"
            params={{ workerId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={`${row.worker_code} · ${row.worker_name}`}
              detail={texts.lastMoved.replace('{date}', formatDay(row.last_moved_on))}
              amount={{
                value: formatRupiah(row.balance),
                unit: row.balance === 0 ? texts.statuses.settled : texts.left,
              }}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
