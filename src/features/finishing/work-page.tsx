import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { finishingReaders, finishingStaff } from './finishing-roles'
import { useWorkFilters } from './use-work-filters'
import { listWork } from './work-requests'
import { WorkRow, workTable } from './work-row'

const texts = messages.finishingWork

export function WorkPage() {
  return (
    <RoleOnly title={texts.title} roles={finishingReaders}>
      <WorkList />
    </RoleOnly>
  )
}

function WorkList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useWorkFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="finishing-work"
      icon="iron"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['finishing', 'work', brand.id]}
      loadPage={(page) => listWork(client, brand.id, page)}
      empty={texts.empty}
      table={workTable}
      action={
        holdsRole(brand, finishingStaff) ? (
          <Button asChild className="sm:self-start">
            <Link to="/finishing/work/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(work) => <WorkRow work={work} namesModel />}
    </ListScreen>
  )
}
