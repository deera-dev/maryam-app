import { useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { addLines } from '@/shared/sale-goods/sale-lines'
import { useGoodsTotal, useSaleLines } from '@/shared/sale-goods/use-goods-total'
import { formatPieces } from '@/shared/stock/stock-lines'
import { saveOrder } from './order-requests'
import {
  buyerOf,
  type OrderInput,
  type OrderOutput,
  orderLabels,
  orderRules,
} from './order-rules'
import { useDescribedOrder } from './use-described-order'

export type OrderFormState = UseFormReturn<OrderInput, unknown, OrderOutput>

type OrderFormProps = {
  orderId: string | null
  draftId?: string | undefined
  load: () => Promise<OrderInput>
  onKept?: (order: OrderOutput) => void
  onSaved: (orderId: string) => unknown
  children: (form: OrderFormState) => ReactNode
}

export function OrderForm({ orderId, draftId, load, ...props }: OrderFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const findLines = useSaleLines()
  const describe = useDescribedOrder()
  const [id] = useState(() => orderId ?? crypto.randomUUID())

  async function save(order: OrderOutput, draft: Parameters<typeof saveOrder>[2]) {
    const { goods, kind, location_id, ordered_on, discount, shipping_fee, note } = order
    const lines = await findLines(goods, {
      locationId: location_id,
      orderId: orderId ?? undefined,
    })
    try {
      await saveOrder(
        client,
        {
          sales_order_id: id,
          brand_id: brand.id,
          kind,
          location_id,
          ordered_on,
          lines,
          total_price: addLines(lines).price - discount + shipping_fee,
          discount,
          shipping_fee,
          note,
          ...buyerOf(order),
          ...(order.payment === 'paid' ? { paid_into: order.paid_into } : {}),
        },
        draft,
      )
    } catch (error) {
      await queryClient.invalidateQueries({ queryKey: ['stock', 'sellable'] })
      throw error
    }
    props.onKept?.(order)
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sales_order', recordId: orderId }}
      draftId={draftId}
      rules={orderRules}
      labels={orderLabels}
      describe={describe}
      load={load}
      save={save}
      onSaved={() => props.onSaved(id)}
      total={(form) => <OrderTotal form={form} orderId={orderId ?? undefined} />}
    >
      {props.children}
    </DraftForm>
  )
}

type OrderTotalProps = { form: OrderFormState; orderId: string | undefined }

function OrderTotal({ form, orderId }: OrderTotalProps) {
  const { pieces, price } = useGoodsTotal(form.watch('goods'), {
    locationId: form.watch('location_id'),
    orderId,
  })
  const total =
    price - Number(form.watch('discount')) + Number(form.watch('shipping_fee'))
  return (
    <>
      <span className="font-semibold">
        {[messages.purchase.total, formatPieces(pieces)].join(' · ')}
      </span>
      <span className="title break-words text-2xl">{formatRupiah(total)}</span>
    </>
  )
}
