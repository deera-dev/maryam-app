import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listRejectReasons } from './reason-requests'

const texts = messages.rejectReason

export function ReasonsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="reject_reasons"
        title={texts.title}
        searchLabel={texts.search}
        sorts={messages.names.sorts}
        filters={[statusFilter]}
        queryKey={['reject_reasons', brand.id]}
        loadPage={(page) => listRejectReasons(client, brand.id, page)}
        empty={texts.empty}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/settings/reject-reasons/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/settings/reject-reasons/$reasonId"
            params={{ reasonId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={row.is_sewing_fault ? texts.causes.sewing : texts.causes.other}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
