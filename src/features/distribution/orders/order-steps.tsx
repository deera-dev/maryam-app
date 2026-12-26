import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { moveOrder, type Order } from './order-requests'
import { SendOrder } from './send-order'

const texts = messages.order

type Step = Parameters<typeof moveOrder>[1]

export function OrderSteps({ order }: { order: Order }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const moving = useMutation({
    mutationFn: (step: Step) => moveOrder(client, step, order.id),
    onSuccess: () => toast(messages.form.saved),
    onSettled: () => refreshRecords(queryClient),
  })
  const step = (name: Step, label: string, isMain = true) => (
    <Button
      variant={isMain ? 'default' : 'outline'}
      pending={moving.isPending && moving.variables === name}
      disabled={moving.isPending}
      onClick={() => moving.mutate(name)}
    >
      {label}
    </Button>
  )

  if (!order.can_change) return null
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex flex-wrap gap-3">
        {order.status === 'new' ? step('pack_sales_order', texts.pack) : null}
        {order.status === 'new' || order.status === 'packed' ? (
          <SendOrder order={order} />
        ) : null}
        {order.status === 'packed'
          ? step('step_back_sales_order', texts.backToNew, false)
          : null}
        {order.status === 'sent' ? step('receive_sales_order', texts.receive) : null}
        {order.status === 'received'
          ? step('step_back_sales_order', texts.backToSent, false)
          : null}
      </div>
      <FormError error={moving.error} />
    </div>
  )
}
