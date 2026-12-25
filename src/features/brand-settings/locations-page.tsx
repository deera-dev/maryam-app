import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ManagerOnly } from './manager-only'
import { listLocations } from './master-requests'
import { statusFilter } from './master-status'
import { rowClasses, SettingsRow } from './settings-row'

const texts = messages.location

const kinds = {
  id: 'kinds' as const,
  label: texts.kind,
  options: Object.entries(texts.kinds).map(([value, label]) => ({ value, label })),
}

export function LocationsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <ManagerOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="locations"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[kinds, statusFilter]}
        queryKey={['locations', brand.id]}
        loadPage={(page) => listLocations(client, brand.id, page)}
        empty={<p className="py-4">{texts.empty}</p>}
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
            <SettingsRow
              name={row.name}
              detail={[texts.kinds[row.kind], row.address].filter(Boolean).join(' · ')}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </ManagerOnly>
  )
}
