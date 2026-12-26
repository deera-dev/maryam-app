import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { formatMonth, monthInPath, moveMonth, thisMonth } from './salary-month'

const texts = messages.salary
const arrowClasses = 'size-13 px-0'

export function MonthBar({ month }: { month: string }) {
  return (
    <nav aria-label={texts.month} className="flex items-center justify-between gap-2">
      <Button asChild variant="outline" className={arrowClasses}>
        <Link
          to="/salaries/$month"
          params={{ month: monthInPath(moveMonth(month, -1)) }}
          aria-label={texts.monthBefore}
        >
          <ChevronLeft aria-hidden className="size-6" />
        </Link>
      </Button>
      <p className="title min-w-0 text-balance text-center text-2xl">
        {formatMonth(month)}
      </p>
      {month < thisMonth() ? (
        <Button asChild variant="outline" className={arrowClasses}>
          <Link
            to="/salaries/$month"
            params={{ month: monthInPath(moveMonth(month, 1)) }}
            aria-label={texts.monthAfter}
          >
            <ChevronRight aria-hidden className="size-6" />
          </Link>
        </Button>
      ) : (
        <span aria-hidden className="size-13" />
      )}
    </nav>
  )
}
