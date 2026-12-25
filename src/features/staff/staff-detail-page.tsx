import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { BackToList } from './back-to-list'
import { ChangeStaffStatus } from './close-staff'
import { SetPassword } from './set-password'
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
  if (failed) return <RetryPage error={failed.error} onRetry={() => failed.refetch()} />
  if (staff.data === undefined || stores.data === undefined) return <LoadingPage />
  if (staff.data === null) {
    return <ScreenMessage title={messages.staff.notFound} back={<BackToList />} />
  }

  const { status, roles, location_ids, permissions, phone, created_at } = staff.data
  const facts = [
    staff.data.full_name ? staff.data.username : null,
    phone,
    messages.staff.signedUp.replace('{date}', formatDay(created_at)),
  ]
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={staffName(staff.data)} isRecord back={<BackToList />}>
        <p className="max-w-full break-words">{facts.filter(Boolean).join(' · ')}</p>
        <StaffStatus status={status} />
      </ScreenHeader>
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
                <div className="flex flex-col items-start gap-3">
                  <SetPassword staff={staff.data} />
                  <ChangeStaffStatus staff={staff.data} />
                </div>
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
