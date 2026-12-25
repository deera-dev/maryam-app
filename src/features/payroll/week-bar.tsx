import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { moveWeek, thisPayday } from './payday'

const texts = messages.payroll
const arrowClasses = 'size-13 px-0'

export function WeekBar({ payday }: { payday: string }) {
  return (
    <nav aria-label={texts.week} className="flex items-center justify-between gap-2">
      <Button asChild variant="outline" className={arrowClasses}>
        <Link
          to="/payroll/$payday"
          params={{ payday: moveWeek(payday, -1) }}
          aria-label={texts.weekBefore}
        >
          <ChevronLeft aria-hidden className="size-6" />
        </Link>
      </Button>
      <p className="title min-w-0 text-balance text-center text-2xl">
        {texts.saturday.replace('{date}', formatDay(payday))}
      </p>
      {payday < thisPayday() ? (
        <Button asChild variant="outline" className={arrowClasses}>
          <Link
            to="/payroll/$payday"
            params={{ payday: moveWeek(payday, 1) }}
            aria-label={texts.weekAfter}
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
