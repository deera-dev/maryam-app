import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { Tabs } from '@/shared/ui/tabs'
import { ChangeStaffStatus } from './close-staff'
import { StaffAccessForm } from './staff-access-form'
import { staffHistoryTables } from './staff-history'
import { getStaff } from './staff-requests'
import { StaffStatus, staffName } from './staff-status'
import { useStores } from './use-stores'

export function StaffDetailPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { staffId = '' } = useParams({ strict: false })
  const stores = useStores(brand.id)
  const staff = useQuery({
    queryKey: ['staff', 'detail', brand.id, staffId],
    queryFn: () => getStaff(client, brand.id, staffId),
  })

  const failed = [staff, stores].find(
    (query) => query.isError && query.data === undefined,
  )
  if (failed)
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  if (staff.data === undefined || stores.data === undefined) return <Loading />
  if (staff.data === null) {
    return (
      <ScreenMessage title={messages.staff.notFound}>
        <BackToList />
      </ScreenMessage>
    )
  }

  const { status, roles, location_ids, permissions, phone, created_at } = staff.data
  const facts = [
    staff.data.full_name ? staff.data.username : null,
    phone,
    messages.staff.signedUp.replace('{date}', formatDay(created_at)),
  ]
  return (
    <section className="flex flex-col gap-5 py-4">
      <BackToList />
      <div className="flex flex-col items-start gap-2">
        <h1 className="max-w-full break-words font-extrabold text-2xl">
          {staffName(staff.data)}
        </h1>
        <p className="max-w-full break-words text-muted-foreground">
          {facts.filter(Boolean).join(' · ')}
        </p>
        <StaffStatus status={status} />
      </div>
      <Tabs
        tabs={[
          {
            id: 'access',
            label: messages.staff.access,
            content: (
              <div className="flex flex-col gap-6">
                <StaffAccessForm
                  key={JSON.stringify([
                    staffId,
                    status,
                    roles,
                    location_ids,
                    permissions,
                  ])}
                  staff={staff.data}
                  stores={stores.data}
                />
                <ChangeStaffStatus staff={staff.data} />
              </div>
            ),
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                key={staffId}
                table="staff"
                recordId={staffId}
                tables={staffHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}

function BackToList() {
  return (
    <Button asChild variant="link" size="inline" className="self-start">
      <Link to="/staff">
        <ChevronLeft aria-hidden className="size-5" />
        {messages.staff.title}
      </Link>
    </Button>
  )
}
