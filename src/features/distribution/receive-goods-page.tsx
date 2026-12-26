import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { matchSent } from '@/shared/stock/received-amounts'
import { piecesOf, ReceiveBar } from '@/shared/stock/received-goods'
import { formatPieces } from '@/shared/stock/stock-lines'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { addPieces } from '@/shared/stock/typed-pieces'
import { type Delivery, receiveGoods } from './delivery-requests'
import { describeRoute, sentModels } from './describe-delivery'
import { DeliveryLink, OpenedDelivery } from './opened-delivery'
import { ReceiveFields } from './receive-fields'
import { receiveRules } from './receive-rules'

const texts = messages.delivery

export function ReceiveGoodsPage() {
  return (
    <RoleOnly title={texts.receive} roles={locationKeepers}>
      <OpenedDelivery>
        {(delivery) => (
          <ScreenMessage
            title={texts.receive}
            body={delivery.can_receive ? describeRoute(delivery) : texts.cannotReceive}
            back={<DeliveryLink delivery={delivery} />}
          >
            {delivery.can_receive ? <ReceiveForm delivery={delivery} /> : null}
          </ScreenMessage>
        )}
      </OpenedDelivery>
    </RoleOnly>
  )
}

function ReceiveForm({ delivery }: { delivery: Delivery }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [rules] = useState(() =>
    receiveRules(delivery.models.flatMap(({ items }) => items)),
  )
  const models = sentModels(delivery.models)

  return (
    <DraftForm
      target={{
        brandId: brand.id,
        formName: 'receive_delivery',
        recordId: delivery.id,
      }}
      rules={rules}
      labels={{ received: texts.goods, reasons: messages.void.reason }}
      describe={{ received: (typed) => formatPieces(addPieces(typed)) }}
      load={async () => ({ received: matchSent(piecesOf(models)), reasons: '{}' })}
      save={(lines, draft) => receiveGoods(client, delivery.id, lines, draft)}
      onSaved={() =>
        navigate({
          to: '/deliveries/$deliveryId',
          params: { deliveryId: delivery.id },
          replace: true,
        })
      }
      bar={({ watch }, pending) => (
        <ReceiveBar models={models} value={watch('received')} pending={pending} />
      )}
    >
      {(form) => <ReceiveFields form={form} models={delivery.models} />}
    </DraftForm>
  )
}
