import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type AppClient, useClient } from '@/lib/supabase'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { allowOverLimit, payWithCredit } from './order-money'
import type { Order } from './order-requests'

const texts = messages.order

type OrderActionProps = {
  order: Order
  label: string
  change: (client: AppClient, orderId: string) => Promise<unknown>
}

function OrderAction({ order, label, change }: OrderActionProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const changing = useMutation({
    mutationFn: () => change(client, order.id),
    onSuccess: () => toast(messages.form.saved),
    onSettled: () => refreshRecords(queryClient),
  })
  return (
    <>
      <Button
        variant="outline"
        className="self-start"
        pending={changing.isPending}
        onClick={() => changing.mutate()}
      >
        {label}
      </Button>
      <FormError error={changing.error} />
    </>
  )
}

export function PayWithCredit({ order }: { order: Order }) {
  const amount = Math.min(order.credit, order.total_price - order.paid)
  return (
    <OrderAction
      order={order}
      label={texts.payWithCredit.replace('{amount}', formatRupiah(amount))}
      change={payWithCredit}
    />
  )
}

export function OverLimit({ order }: { order: Order }) {
  const { debt_limit, debt_if_sent, is_over_limit, can_allow, allowed_at } = order
  if (!is_over_limit || debt_limit === null || debt_if_sent === null) {
    return allowed_at ? (
      <p className="text-muted-foreground">
        {texts.allowedBy
          .replace('{name}', order.allowed_by_name ?? messages.history.system)
          .replace('{time}', formatDayAndTime(allowed_at))}
      </p>
    ) : null
  }
  return (
    <section className="panel flex flex-col gap-3 p-5">
      <h2 className="title text-2xl">{texts.overLimit}</h2>
      <p>
        {texts.overLimitBody
          .replace('{debt}', formatRupiah(debt_if_sent))
          .replace('{limit}', formatRupiah(debt_limit))}
      </p>
      {can_allow ? (
        <OrderAction order={order} label={texts.allow} change={allowOverLimit} />
      ) : (
        <p className="text-muted-foreground">{texts.askToAllow}</p>
      )}
    </section>
  )
}
