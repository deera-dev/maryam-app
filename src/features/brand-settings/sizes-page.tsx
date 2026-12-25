import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ManagerOnly } from './manager-only'
import { listSizes } from './master-requests'
import { statusFilter } from './master-status'
import { rowClasses, SettingsRow } from './settings-row'

const texts = messages.size

export function SizesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <ManagerOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="sizes"
        title={texts.title}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[statusFilter]}
        queryKey={['sizes', brand.id]}
        loadPage={(page) => listSizes(client, brand.id, page)}
        empty={<p className="py-4">{texts.empty}</p>}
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
            <SettingsRow name={row.name} archived={row.archived_at !== null} />
          </Link>
        )}
      </ListScreen>
    </ManagerOnly>
  )
}
