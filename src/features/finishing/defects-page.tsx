import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listDefects } from './defect-requests'
import { DefectRow, defectTable } from './defect-row'
import { finishingReaders, finishingStaff } from './finishing-roles'
import { useDefectFilters } from './use-defect-filters'

const texts = messages.finishingDefect

export function DefectsPage() {
  return (
    <RoleOnly title={texts.title} roles={finishingReaders}>
      <DefectList />
    </RoleOnly>
  )
}

function DefectList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useDefectFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="finishing-defects"
      icon="iron"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['finishing', 'defects', brand.id]}
      loadPage={(page) => listDefects(client, brand.id, page)}
      empty={texts.empty}
      table={defectTable}
      action={
        holdsRole(brand, finishingStaff) ? (
          <Button asChild className="sm:self-start">
            <Link to="/finishing/defects/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(defect) => <DefectRow defect={defect} namesModel />}
    </ListScreen>
  )
}
