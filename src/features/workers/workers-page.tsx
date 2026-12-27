import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { workerFileRows } from './worker-file'
import { listWorkers } from './worker-requests'
import { workerEditors, workerReaders } from './worker-roles'
import { describeKinds, workerTable } from './worker-table'

const texts = messages.worker

const kindFilter = {
  id: 'kinds' as const,
  label: texts.kind,
  options: toOptions(texts.kinds),
}

const advanceFilter = {
  id: 'advances' as const,
  label: messages.cashAdvance.title,
  options: [{ value: 'yes', label: texts.withAdvance }],
}

export function WorkersPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title} roles={workerReaders}>
      <ListScreen
        key={brand.id}
        screen="workers"
        icon="people"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[kindFilter, advanceFilter, statusFilter]}
        queryKey={['workers', brand.id]}
        loadPage={(page) => listWorkers(client, brand.id, page)}
        empty={texts.empty}
        table={workerTable}
        file={{
          name: 'pekerja',
          toRows: (rows) => workerFileRows(client, brand.id, rows),
        }}
        tools={
          holdsRole(brand, workerEditors) ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/workers/fill">{messages.workerSheet.title}</Link>
            </Button>
          ) : null
        }
        action={
          holdsRole(brand, workerEditors) ? (
            <Button asChild className="sm:self-start">
              <Link to="/workers/new">
                <Plus aria-hidden className="size-5" />
                {texts.add}
              </Link>
            </Button>
          ) : null
        }
      >
        {(row) => (
          <Link
            to="/workers/$workerId"
            params={{ workerId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={[texts.codeIs.replace('{code}', row.code), describeKinds(row)]
                .filter(Boolean)
                .join(' · ')}
              archived={row.archived_at !== null}
              {...(row.advance > 0
                ? {
                    amount: {
                      value: formatRupiah(row.advance),
                      unit: messages.cashAdvance.left,
                    },
                  }
                : {})}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
