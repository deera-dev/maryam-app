import { useQuery } from '@tanstack/react-query'
import { Link, type LinkProps } from '@tanstack/react-router'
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

type WaitingPage = { page: PageId; status?: string } | Pick<LinkProps, 'to'>

const waitingPages: Record<WaitingKind, WaitingPage> = {
  staff_approval: { page: 'staff', status: 'pending' },
  password_request: { page: 'passwordRequests' },
  deduction: { page: 'deductions' },
  unpaid_wage: { page: 'payWages' },
  unpaid_salary: { page: 'salaries', status: 'unpaid' },
  unclosed_drawer: { page: 'closeDrawer' },
  cash_difference: { page: 'cashClosings', status: 'unchecked' },
  due_payable: { page: 'debts', status: 'due_soon' },
  problem_report: { page: 'problemReports', status: 'new' },
  stock_count: { page: 'stockCounts', status: 'open' },
  incoming_delivery: { page: 'deliveries', status: 'sent' },
  delivery_difference: { page: 'deliveries', status: 'difference' },
  finishing_goods: { page: 'finishingBatches', status: 'sent' },
  finishing_work: { page: 'finishing', status: 'at_finishing' },
  uncarded_cut: { to: '/sewing/cards/new' },
  uncut_work_order: { page: 'workOrders', status: 'uncut' },
  unsent_order: { page: 'orders', status: 'new,packed' },
  over_limit_order: { page: 'orders', status: 'new,packed' },
}

const onlyOnePages: Partial<Record<WaitingKind, LinkProps['to']>> = {
  incoming_delivery: '/deliveries/waiting',
  finishing_goods: '/finishing/batches/waiting',
}

function linkTo(kind: WaitingKind, amount: number): Pick<LinkProps, 'to' | 'search'> {
  const onlyOne = onlyOnePages[kind]
  if (onlyOne && amount === 1) return { to: onlyOne }
  const waiting = waitingPages[kind]
  if (!('page' in waiting)) return waiting
  const { page, status } = waiting
  return {
    to: appPages[page].to,
    ...(status ? { search: { status } as LinkProps['search'] } : {}),
  }
}

export function WaitingWork() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const waiting = useQuery({
    queryKey: ['waiting-work', brand.id],
    queryFn: async () => {
      const { data, error } = await client.rpc('my_waiting_work', { brand_id: brand.id })
      if (error) throw error
      return data.filter(({ kind }) => kind in waitingPages)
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
                {...linkTo(kind, amount)}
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
