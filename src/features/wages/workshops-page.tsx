import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { activeOrArchived, fileRows, keepDigits } from '@/shared/list/list-file'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listWorkshops } from './workshop-requests'

const texts = messages.workshop

export function WorkshopsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="sewing_workshops"
        icon="sewingMachine"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={messages.names.sorts}
        filters={[statusFilter]}
        queryKey={['sewing_workshops', brand.id]}
        loadPage={(page) => listWorkshops(client, brand.id, page)}
        empty={texts.empty}
        file={{
          name: 'tempat-jahit-luar',
          toRows: (rows) =>
            fileRows(
              [
                [texts.code, ({ code }) => code],
                [texts.name, ({ name }) => name],
                [texts.phone, ({ phone }) => keepDigits(phone)],
                [messages.settings.statusLabel, activeOrArchived],
              ],
              rows,
            ),
        }}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/settings/workshops/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/settings/workshops/$workshopId"
            params={{ workshopId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={[texts.codeIs.replace('{code}', row.code), row.phone]
                .filter(Boolean)
                .join(' · ')}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
