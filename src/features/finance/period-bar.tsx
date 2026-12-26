import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { currentPeriod, describePeriod, moveBy, type Step, searchOf } from './period'

const texts = messages.cashBalance
const steps: Step[] = ['day', 'month']
const arrowClasses = 'size-13 px-0'
const stepClasses =
  'press flex min-h-13 flex-1 items-center justify-center rounded-full px-6 font-semibold text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-chosen aria-[current=page]:font-bold aria-[current=page]:text-on-chosen aria-[current=page]:shadow-card'

function otherPeriod(step: Step, at: string) {
  if (step === 'month') return at.slice(0, 7)
  const latest = currentPeriod('day')
  return latest.startsWith(at) ? latest : `${at}-01`
}

export function PeriodBar({ step, at }: { step: Step; at: string }) {
  return (
    <nav aria-label={texts.period} className="flex max-w-xl flex-col gap-4">
      <div className="flex gap-1 rounded-[2rem] bg-wash p-1.5">
        {steps.map((option) => (
          <Link
            key={option}
            to="/finance/balances"
            search={searchOf(option, option === step ? at : otherPeriod(option, at))}
            aria-current={option === step ? 'page' : undefined}
            activeProps={{}}
            className={stepClasses}
          >
            {texts.steps[option]}
          </Link>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" className={arrowClasses}>
          <Link
            to="/finance/balances"
            search={searchOf(step, moveBy(step, at, -1))}
            aria-label={texts.before[step]}
          >
            <ChevronLeft aria-hidden className="size-6" />
          </Link>
        </Button>
        <p className="title min-w-0 text-balance text-center text-2xl">
          {describePeriod(step, at)}
        </p>
        {at < currentPeriod(step) ? (
          <Button asChild variant="outline" className={arrowClasses}>
            <Link
              to="/finance/balances"
              search={searchOf(step, moveBy(step, at, 1))}
              aria-label={texts.after[step]}
            >
              <ChevronRight aria-hidden className="size-6" />
            </Link>
          </Button>
        ) : (
          <span aria-hidden className="size-13" />
        )}
      </div>
    </nav>
  )
}
