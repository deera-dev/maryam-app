import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { activeOrArchived, fileRows } from '@/shared/list/list-file'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listTasks } from './task-requests'

const texts = messages.finishingTask

export function TasksPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="finishing_tasks"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={messages.size.sorts}
        filters={[statusFilter]}
        queryKey={['finishing_tasks', brand.id]}
        loadPage={(page) => listTasks(client, brand.id, page)}
        empty={texts.empty}
        file={{
          name: 'pekerjaan-finishing',
          toRows: (rows) =>
            fileRows(
              [
                [texts.name, ({ name }) => name],
                [messages.wageRate.amount, ({ amount }) => amount],
                [messages.settings.statusLabel, activeOrArchived],
              ],
              rows,
            ),
        }}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/settings/finishing-tasks/new">
                <Plus aria-hidden className="size-5" />
                {texts.add}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings/finishing-tasks/order">{texts.order}</Link>
            </Button>
          </div>
        }
      >
        {(row) => (
          <Link
            to="/settings/finishing-tasks/$taskId"
            params={{ taskId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={
                row.amount === null
                  ? texts.noRate
                  : texts.rate.replace('{amount}', formatRupiah(row.amount))
              }
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
