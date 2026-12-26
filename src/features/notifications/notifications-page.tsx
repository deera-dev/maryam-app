import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { listNotifications } from './notification-requests'
import { NotificationRow } from './notification-row'
import { PhonePanel } from './phone-panel'
import { useReadNotifications, useUnreadCount } from './use-notifications'

const texts = messages.notification

const filters = [
  { id: 'statuses' as const, label: texts.status, options: toOptions(texts.statuses) },
  { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.kinds) },
]

export function NotificationsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <ListScreen
      key={brand.id}
      screen="notifications"
      icon="bell"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['notifications', 'list', brand.id]}
      loadPage={(page) => listNotifications(client, brand.id, page)}
      empty={texts.empty}
      top={<PhonePanel />}
      tools={<ReadAll />}
    >
      {(notice) => <NotificationRow notice={notice} />}
    </ListScreen>
  )
}

function ReadAll() {
  const { data: unread = 0 } = useUnreadCount()
  const reading = useReadNotifications()
  if (unread === 0) return null
  return (
    <Button
      variant="outline"
      size="sm"
      pending={reading.isPending}
      onClick={() => reading.mutate(undefined)}
    >
      {texts.readAll}
    </Button>
  )
}
