import { ChevronDown } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'

type CodeAmountsProps = {
  code: string
  detail: string
  error?: string | undefined
  total: number
  isOpenAtFirst: boolean
  children: ReactNode
}

export function CodeAmounts(props: CodeAmountsProps) {
  const { code, detail, error, total, isOpenAtFirst, children } = props
  const [isOpen, setIsOpen] = useState(isOpenAtFirst)
  return (
    <section
      aria-label={code}
      className="flex w-full min-w-0 flex-col border-t first:border-t-0"
    >
      <h2>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="-mx-3 flex min-h-19 w-[calc(100%+1.5rem)] items-center gap-3 rounded-control px-3 py-3 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="break-words font-bold text-lg leading-tight tracking-tight">
              {code}
            </span>
            <span
              className={cn(
                'break-words font-medium text-base',
                error ? 'text-destructive' : 'text-muted-foreground',
              )}
            >
              {error ?? detail}
            </span>
          </span>
          <span className="title shrink-0 text-2xl">{formatNumber(total)}</span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
              isOpen && 'rotate-180',
            )}
          />
        </button>
      </h2>
      {isOpen ? <div className="flex flex-col gap-4 pt-1 pb-5">{children}</div> : null}
    </section>
  )
}
