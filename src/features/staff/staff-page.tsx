import { Link } from '@tanstack/react-router'
import { ChevronRight, Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import type { ListFilter } from '@/shared/list/use-list-choices'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { listStaff, type StaffFilter, type StaffListRow } from './staff-requests'
import { describeRoles, StaffStatus, staffName, toOptions } from './staff-status'
import { useStores } from './use-stores'

export function StaffPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const stores = useStores(brand.id)

  if (stores.data === undefined) {
    return stores.isError ? (
      <RetryMessage error={stores.error} onRetry={() => stores.refetch()} />
    ) : (
      <Loading />
    )
  }

  const filters: ListFilter<StaffFilter>[] = [
    { id: 'roles', label: messages.staff.roles, options: toOptions(messages.role) },
    {
      id: 'statuses',
      label: messages.staff.statusLabel,
      options: toOptions(messages.staff.status),
    },
    { id: 'stores', label: messages.staff.stores, options: stores.data },
  ]

  return (
    <ListScreen
      key={brand.id}
      screen="staff"
      title={messages.staff.title}
      action={brand.is_owner ? <CreateStaffLink /> : null}
      searchLabel={messages.staff.search}
      sorts={messages.staff.sorts}
      filters={filters.filter(({ options }) => options.length > 0)}
      queryKey={['staff', 'list', brand.id]}
      loadPage={(page) => listStaff(client, brand.id, page)}
      empty={<p className="py-4">{messages.staff.empty}</p>}
    >
      {(staff) => <StaffRow staff={staff} />}
    </ListScreen>
  )
}

function CreateStaffLink() {
  return (
    <Button asChild className="self-start">
      <Link to="/staff/new">
        <Plus aria-hidden className="size-5" />
        {messages.staff.create}
      </Link>
    </Button>
  )
}

function StaffRow({ staff }: { staff: StaffListRow }) {
  return (
    <Link
      to="/staff/$staffId"
      params={{ staffId: staff.id }}
      className="flex min-h-18 items-center gap-3 py-3 outline-none hover:bg-field focus-visible:ring-[3px] focus-visible:ring-primary/50"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg">{staffName(staff)}</span>
        <span className="text-muted-foreground">
          {staff.status === 'pending'
            ? messages.staff.signedUp.replace('{date}', formatDay(staff.created_at))
            : describeRoles(staff)}
        </span>
      </span>
      {staff.status === 'active' ? null : <StaffStatus status={staff.status} />}
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  )
}
