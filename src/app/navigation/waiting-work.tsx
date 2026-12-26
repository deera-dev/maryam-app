import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { cardClasses, rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { useWaitingWork } from './use-waiting-work'
import { isDecision, linkTo, type WaitingKind } from './waiting-pages'

type WaitingRow = { kind: WaitingKind; amount: number }

export function WaitingWork() {
  const { data } = useWaitingWork()
  return (
    <WaitingSection title={messages.waiting.title}>
      <WaitingRows rows={data} />
    </WaitingSection>
  )
}

export function WaitingDecisions() {
  const { data } = useWaitingWork()
  return (
    <WaitingSection title={messages.waiting.forYou}>
      <WaitingRows rows={data?.filter(isDecision)} />
    </WaitingSection>
  )
}

export function WaitingTeam() {
  const { data } = useWaitingWork()
  const rows = data?.filter((row) => !isDecision(row)) ?? []
  if (rows.length === 0) return null
  return (
    <WaitingSection title={messages.waiting.forTeam}>
      <WaitingRows rows={rows} />
    </WaitingSection>
  )
}

function WaitingSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 pt-4">
      <h2 id={id} className="title text-2xl">
        {title}
      </h2>
      {children}
    </section>
  )
}

function WaitingRows({ rows }: { rows: WaitingRow[] | undefined }) {
  const { error, isError, refetch } = useWaitingWork()
  if (!rows && isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <FormError error={error} />
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          {messages.error.retry}
        </Button>
      </div>
    )
  }
  if (!rows) return <div className="h-14 rounded-card bg-wash" />
  if (rows.length === 0) {
    return <p className="text-muted-foreground">{messages.waiting.empty}</p>
  }
  return (
    <ul className="grid gap-2 xl:grid-cols-2">
      {rows.map(({ kind, amount }) => (
        <li key={kind} className={cardClasses}>
          <Link
            {...linkTo(kind, amount)}
            className={cn(rowClasses, 'min-h-17 justify-between font-semibold text-lg')}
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
  )
}
