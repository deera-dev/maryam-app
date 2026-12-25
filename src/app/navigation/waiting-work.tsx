import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { cardClasses, rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { appPages, type PageId } from './app-pages'

type WaitingKind = Database['public']['Enums']['waiting_kind']

const waitingPages: Record<WaitingKind, PageId> = {
  staff_approval: 'staff',
  password_request: 'passwordRequests',
  deduction: 'deductions',
  unpaid_wage: 'payWages',
  stock_count: 'stockCounts',
  incoming_delivery: 'deliveries',
  delivery_difference: 'deliveries',
  uncut_work_order: 'workOrders',
}

export function WaitingWork() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const waiting = useQuery({
    queryKey: ['waiting-work', brand.id],
    queryFn: async () => {
      const { data, error } = await client.rpc('my_waiting_work', { brand_id: brand.id })
      if (error) throw error
      return data
    },
  })

  return (
    <section aria-labelledby="waiting" className="flex flex-col gap-3 pt-4">
      <h2 id="waiting" className="title text-2xl">
        {messages.waiting.title}
      </h2>
      {waiting.data?.length === 0 ? (
        <p className="text-muted-foreground">{messages.waiting.empty}</p>
      ) : null}
      {waiting.isPending ? <div className="h-14 rounded-card bg-wash" /> : null}
      {waiting.isError && !waiting.data ? (
        <div className="flex flex-col items-start gap-3">
          <FormError error={waiting.error} />
          <Button variant="outline" size="sm" onClick={() => waiting.refetch()}>
            {messages.error.retry}
          </Button>
        </div>
      ) : null}
      {waiting.data && waiting.data.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {waiting.data.map(({ kind, amount }) => (
            <li key={kind} className={cardClasses}>
              <Link
                to={appPages[waitingPages[kind]].to}
                className={cn(
                  rowClasses,
                  'min-h-17 justify-between font-semibold text-lg',
                )}
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span className="title -ml-1 flex size-12 shrink-0 items-center justify-center rounded-full bg-wash text-primary text-xl">
                    {amount}
                  </span>
                  {messages.waiting.kinds[kind].replace('{amount} ', ' ')}
                </span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
