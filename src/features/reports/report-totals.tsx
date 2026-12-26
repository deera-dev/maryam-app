import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatAmount } from './format-amount'
import type { Amounts } from './report-requests'
import type { ReportSearch } from './report-search'
import type { ReportTotal } from './report-types'

const tileClasses =
  'flex h-full min-h-21 min-w-0 flex-col justify-center gap-0.5 px-4 py-3 sm:px-5'

type ReportTotalsProps = {
  label: string
  totals: ReportTotal[]
  amounts: Amounts
  search: ReportSearch
}

export function ReportTotals({ label, totals, amounts, search }: ReportTotalsProps) {
  const { brand } = useCurrentStaff()
  const shown = totals.flatMap((total) => {
    const amount = amounts[total.key]
    return typeof amount === 'number' ? [{ ...total, amount }] : []
  })
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-2.5 xl:grid-cols-3">
      {shown.map(({ key, label: name, kind, amount, open }, index) => {
        const isMain = index === 0
        const link = open?.(search, brand)
        const content = (
          <>
            <span
              className={cn(
                'flex items-center justify-between gap-1 font-semibold',
                !isMain && 'text-muted-foreground',
              )}
            >
              {name}
              {link ? <ChevronRight aria-hidden className="size-5 shrink-0" /> : null}
            </span>{' '}
            <span
              className={cn(
                'title break-words font-bold',
                isMain ? 'text-3xl' : 'text-xl sm:text-2xl',
              )}
            >
              {formatAmount(kind, amount)}
            </span>
          </>
        )
        return (
          <li
            key={key}
            className={
              isMain
                ? 'satin overflow-hidden rounded-card bg-satin shadow-raised col-span-2 xl:col-span-3'
                : 'panel overflow-hidden'
            }
          >
            {link ? (
              <Link
                {...link}
                className={cn(
                  tileClasses,
                  'press outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset',
                  !isMain && 'hover:bg-wash',
                )}
              >
                {content}
              </Link>
            ) : (
              <div className={tileClasses}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
