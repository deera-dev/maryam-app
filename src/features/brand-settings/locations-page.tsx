import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listLocations } from './master-requests'

const texts = messages.location

const kinds = {
  id: 'kinds' as const,
  label: texts.kind,
  options: toOptions(texts.kinds),
}

export function LocationsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="locations"
        icon="warehouse"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[kinds, statusFilter]}
        queryKey={['locations', brand.id]}
        loadPage={(page) => listLocations(client, brand.id, page)}
        empty={texts.empty}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/settings/locations/new">
                <Plus aria-hidden className="size-5" />
                {texts.add}
              </Link>
            </Button>
          </div>
        }
      >
        {(row) => (
          <Link
            to="/settings/locations/$locationId"
            params={{ locationId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={[texts.kinds[row.kind], row.address].filter(Boolean).join(' · ')}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
