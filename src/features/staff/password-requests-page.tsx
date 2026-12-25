import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatMoment } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { AnswerPasswordRequest } from './answer-password-request'
import { BackToList } from './back-to-list'
import { listPasswordRequests, type PasswordRequest } from './password-request-list'
import { staffName, toOptions } from './staff-status'

const text = messages.passwordRequest

const badges = {
  waiting: 'pending',
  approved: 'inProgress',
  rejected: 'voided',
  used: 'done',
  expired: 'draft',
} as const

export function PasswordRequestsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  if (!brand.is_owner) {
    return (
      <ScreenMessage
        title={text.title}
        body={messages.error.notAllowed}
        back={<BackToList />}
      />
    )
  }
  return (
    <ListScreen
      key={brand.id}
      screen="password-requests"
      icon="lock"
      title={text.title}
      back={<BackToList />}
      searchLabel={text.search}
      sorts={text.sorts}
      filters={[
        { id: 'statuses', label: text.statusLabel, options: toOptions(text.status) },
      ]}
      queryKey={['staff', 'password-requests', brand.id]}
      loadPage={(page) => listPasswordRequests(client, brand.id, page)}
      empty={text.empty}
    >
      {(request) => <RequestRow request={request} />}
    </ListScreen>
  )
}

function RequestRow({ request }: { request: PasswordRequest }) {
  const row = (
    <RecordRow
      name={staffName(request)}
      detail={text.asked.replace('{time}', formatMoment(request.created_at))}
      badge={
        <StatusBadge
          status={badges[request.status]}
          label={text.status[request.status]}
        />
      }
    />
  )
  if (request.status === 'waiting' || request.status === 'approved') {
    return <AnswerPasswordRequest request={request}>{row}</AnswerPasswordRequest>
  }
  return (
    <Link
      to="/staff/$staffId"
      params={{ staffId: request.staff_id }}
      className={rowClasses}
    >
      {row}
    </Link>
  )
}
