import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { nameOf, useChoiceLoader, useChoices } from '@/shared/records/use-choices'
import { returnedAmounts } from '@/shared/sale-goods/returned-goods'
import { ScreenMessage } from '@/shared/screen-message'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { OpenedOrder, OrderLink } from '../orders/opened-order'
import type { Order } from '../orders/order-requests'
import { orderKeepers } from '../orders/order-roles'
import { recordOrderReturn } from './order-return-requests'
import { ReturnFields } from './return-fields'
import { orderReturnRules } from './return-rules'
import { useReturnWorth } from './use-return-worth'

const texts = messages.orderReturn

export function NewOrderReturnPage() {
  return (
    <RoleOnly title={texts.record} roles={orderKeepers}>
      <OpenedOrder>
        {(order) => (
          <ScreenMessage
            title={texts.record}
            body={texts.recordBody}
            back={<OrderLink order={order} />}
          >
            {order.can_return ? <ReturnForm order={order} /> : <p>{texts.nothingLeft}</p>}
          </ScreenMessage>
        )}
      </OpenedOrder>
    </RoleOnly>
  )
}

function ReturnForm({ order }: { order: Order }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const loadChoices = useChoiceLoader()
  const locations = useStockLocations()
  const accounts = useChoices('cash_accounts')
  const [returnId] = useState(() => crypto.randomUUID())

  async function load() {
    const choices = await loadChoices('cash_accounts')
    const paidInto = order.payments.map(({ cash_account_name }) => cash_account_name)
    const likely = choices.find(({ label }) => paidInto.includes(label)) ?? choices[0]
    return {
      items: '{}',
      location_id: order.location_id,
      reason: '',
      refund: 'now',
      refund_from: likely?.value ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'order_return', recordId: order.id }}
      rules={orderReturnRules}
      labels={{
        items: messages.order.goods,
        location_id: texts.location,
        reason: texts.reason,
        refund: texts.refund,
        refund_from: texts.refundFrom,
      }}
      describe={{
        items: (items) =>
          messages.order.typedLines.replace(
            '{amount}',
            String(returnedAmounts(items).length),
          ),
        location_id: (id) => nameOf(locations.data, id),
        refund: (refund) => texts.refunds[refund === 'keep' ? 'keep' : 'now'],
        refund_from: (id) => nameOf(accounts.data, id),
      }}
      load={load}
      save={({ refund, refund_from, ...returned }, draft) =>
        recordOrderReturn(
          client,
          {
            order_return_id: returnId,
            sales_order_id: order.id,
            ...returned,
            ...(refund === 'now' && refund_from ? { refund_from } : {}),
          },
          draft,
        )
      }
      onSaved={() =>
        navigate({
          to: '/orders/$orderId',
          params: { orderId: order.id },
          replace: true,
        })
      }
      total={({ watch }) => <ReturnTotal orderId={order.id} items={watch('items')} />}
    >
      {(form) => <ReturnFields order={order} form={form} />}
    </DraftForm>
  )
}

function ReturnTotal({ orderId, items }: { orderId: string; items: string }) {
  const { total } = useReturnWorth(orderId, items)
  return (
    <>
      <span className="font-semibold">{texts.billDown}</span>
      <span className="title text-2xl">{formatRupiah(total)}</span>
    </>
  )
}
