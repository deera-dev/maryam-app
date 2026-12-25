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
import { listCutters } from './cutter-requests'

const texts = messages.cutter

export function CuttersPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="cutters"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        icon="scissors"
        searchLabel={texts.search}
        sorts={messages.names.sorts}
        filters={[statusFilter]}
        queryKey={['cutters', brand.id]}
        loadPage={(page) => listCutters(client, brand.id, page)}
        empty={texts.empty}
        file={{
          name: 'tukang-potong',
          toRows: (rows) =>
            fileRows(
              [
                [texts.initials, ({ initials }) => initials],
                [texts.name, ({ name }) => name],
                [messages.settings.statusLabel, activeOrArchived],
              ],
              rows,
            ),
        }}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/settings/cutters/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/settings/cutters/$cutterId"
            params={{ cutterId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              code={row.initials}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
