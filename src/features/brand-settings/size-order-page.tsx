import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { OrderList } from '@/shared/records/order-list'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { listSizes, orderSizes } from './master-requests'

const texts = messages.size

export function SizeOrderPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.order}>
      <ScreenMessage
        title={texts.order}
        body={texts.orderHint}
        back={<BackLink to="/settings/sizes">{texts.title}</BackLink>}
      >
        <OrderList
          label={texts.order}
          empty={texts.empty}
          queryKey={['sizes', brand.id]}
          load={() =>
            listSizes(client, brand.id, {
              search: '',
              sort: 'place',
              chosen: { statuses: [] },
              after_id: undefined,
              page_size: 100,
            })
          }
          save={(ids) => orderSizes(client, brand.id, ids)}
        />
      </ScreenMessage>
    </RoleOnly>
  )
}
