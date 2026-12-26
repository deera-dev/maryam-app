import { Link, type LinkProps } from '@tanstack/react-router'
import { type ReactNode, useId } from 'react'
import { messages } from '@/shared/messages'

const lineClasses = 'flex min-h-15 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3'

type AmountListProps = { title: string; empty: string; children: ReactNode[] }

export function AmountList({ title, empty, children }: AmountListProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex max-w-xl flex-col gap-3">
      <h2 id={id} className="title text-2xl">
        {title}
      </h2>
      {children.length > 0 ? (
        <ul aria-labelledby={id} className="panel overflow-hidden">
          {children}
        </ul>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </section>
  )
}

type AmountLineProps = {
  name: string
  amount: string
  unit?: string
  detail: string
  page: Pick<LinkProps, 'to' | 'params' | 'search'>
}

export function AmountLine({ name, amount, unit, detail, page }: AmountLineProps) {
  return (
    <li className="border-b last:border-b-0">
      <Link
        {...page}
        className={`${lineClasses} outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset`}
      >
        <span className="min-w-0 flex-1 break-words font-bold text-lg">{name}</span>
        <span className="ml-auto flex flex-col items-end leading-tight">
          <span className="title text-xl">{amount}</span>
          {unit ? <span className="text-muted-foreground">{unit}</span> : null}
        </span>
        <span className="w-full break-words text-muted-foreground">
          {detail || messages.cashBalance.unchanged}
        </span>
      </Link>
    </li>
  )
}
