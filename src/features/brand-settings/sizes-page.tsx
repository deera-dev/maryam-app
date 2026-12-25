import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { activeOrArchived, fileRows } from '@/shared/list/list-file'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listSizes } from './master-requests'

const texts = messages.size

export function SizesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="sizes"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[statusFilter]}
        queryKey={['sizes', brand.id]}
        loadPage={(page) => listSizes(client, brand.id, page)}
        empty={texts.empty}
        file={{
          name: 'ukuran',
          toRows: (rows) =>
            fileRows(
              [
                [texts.name, ({ name }) => name],
                [messages.settings.statusLabel, activeOrArchived],
              ],
              rows,
            ),
        }}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/settings/sizes/new">
                <Plus aria-hidden className="size-5" />
                {texts.add}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings/sizes/order">{texts.order}</Link>
            </Button>
          </div>
        }
      >
        {(row) => (
          <Link
            to="/settings/sizes/$sizeId"
            params={{ sizeId: row.id }}
            className={rowClasses}
          >
            <RecordRow name={row.name} archived={row.archived_at !== null} />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
