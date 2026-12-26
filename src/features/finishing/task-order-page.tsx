import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { OrderList } from '@/shared/records/order-list'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { listTasksInOrder, orderTasks } from './task-requests'

const texts = messages.finishingTask

export function TaskOrderPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.order}>
      <ScreenMessage
        title={texts.order}
        body={texts.orderHint}
        back={<BackLink to="/settings/finishing-tasks">{texts.title}</BackLink>}
      >
        <OrderList
          label={texts.order}
          empty={texts.empty}
          queryKey={['finishing_tasks', brand.id]}
          load={() => listTasksInOrder(client, brand.id)}
          save={(ids) => orderTasks(client, brand.id, ids)}
        />
      </ScreenMessage>
    </RoleOnly>
  )
}
