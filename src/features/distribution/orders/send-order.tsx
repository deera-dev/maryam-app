import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { type Order, sendOrder } from './order-requests'
import { shortGoods } from './short-goods'

const texts = messages.order

export function SendOrder({ order }: { order: Order }) {
  return (
    <Sheet
      name="send-order"
      title={texts.send}
      trigger={
        <Button
          variant={order.status === 'packed' ? 'default' : 'outline'}
          disabled={order.is_over_limit || shortGoods(order).length > 0}
        >
          {texts.send}
        </Button>
      }
    >
      {(close) => <SendForm order={order} onSent={close} />}
    </Sheet>
  )
}

function SendForm({ order, onSent }: { order: Order; onSent: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [courier, setCourier] = useState(order.courier ?? '')
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number ?? '')
  const sending = useMutation({
    mutationFn: () =>
      sendOrder(client, {
        sales_order_id: order.id,
        courier,
        tracking_number: trackingNumber,
      }),
    onSuccess: () => {
      onSent()
      toast(texts.sentNow)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        sending.mutate()
      }}
    >
      <p>{texts.sendBody.replace('{place}', order.location_name)}</p>
      <FormField
        label={texts.courier}
        hint={texts.optional}
        autoComplete="off"
        maxLength={60}
        value={courier}
        onChange={({ target }) => setCourier(target.value)}
      />
      <FormField
        label={texts.trackingNumber}
        hint={texts.optional}
        autoComplete="off"
        maxLength={60}
        value={trackingNumber}
        onChange={({ target }) => setTrackingNumber(target.value)}
      />
      <FormError error={sending.error} />
      <Button type="submit" pending={sending.isPending}>
        {texts.send}
      </Button>
    </form>
  )
}
