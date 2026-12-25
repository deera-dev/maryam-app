import { useQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { TaskLink } from './task-link'
import type { TaskId } from './tasks'

type WaitingKind = Database['public']['Enums']['waiting_kind']

const waitingTasks: Record<WaitingKind, TaskId> = { staff_approval: 'approveStaff' }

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
    <section aria-labelledby="waiting" className="flex flex-col gap-2">
      <h2 id="waiting" className="font-display text-2xl">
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
        <ul className="panel px-4">
          {waiting.data.map(({ kind, amount }) => (
            <li key={kind} className="border-b last:border-b-0">
              <TaskLink
                task={waitingTasks[kind]}
                className="flex min-h-14 items-center justify-between gap-4 py-2 font-semibold outline-none focus-visible:rounded-control focus-visible:ring-[3px] focus-visible:ring-primary/50"
              >
                <span>
                  <span className="mr-2.5 font-bold text-2xl text-primary">{amount}</span>
                  {messages.waiting.kinds[kind].replace('{amount} ', ' ')}
                </span>
                <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
              </TaskLink>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
