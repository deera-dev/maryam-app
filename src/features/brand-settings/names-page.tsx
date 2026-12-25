import { Link, useParams } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { nameLists, readNameList } from '@/shared/records/name-lists'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listNames } from './name-requests'

export function NamesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const list = readNameList(useParams({ strict: false }).list)
  const { roles, texts } = nameLists[list]

  return (
    <RoleOnly title={texts.title} roles={roles}>
      <ListScreen
        key={`${brand.id}:${list}`}
        screen={list}
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={messages.names.sorts}
        filters={[statusFilter]}
        queryKey={['names', list, brand.id]}
        loadPage={(page) => listNames(client, list, brand.id, page)}
        empty={texts.empty}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/settings/names/$list/new" params={{ list }}>
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/settings/names/$list/$nameId"
            params={{ list, nameId: row.id }}
            className={rowClasses}
          >
            <RecordRow name={row.name} archived={row.archived_at !== null} />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
