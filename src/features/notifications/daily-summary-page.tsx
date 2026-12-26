import { useQuery } from '@tanstack/react-query'
import { Link, useSearch } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { AmountLine, AmountList } from '@/shared/records/amount-list'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { dayToShow, moveDay, nameDay } from './summary-day'
import { linePage, writeAmounts } from './summary-lines'
import { getDailySummary, type SummaryLine, type SummaryPart } from './summary-requests'
import { summaryReaders } from './summary-roles'

const texts = messages.dailySummary
const parts = Object.keys(texts.parts) as SummaryPart[]
const arrowClasses = 'size-13 px-0'

export function DailySummaryPage() {
  const { brand } = useCurrentStaff()
  const day = dayToShow(useSearch({ strict: false }).day)

  return (
    <RoleOnly title={texts.title} roles={summaryReaders}>
      <section className="flex flex-col gap-6 pb-6">
        <ScreenHeader
          title={texts.title}
          back={<BackLink to="/notifications">{messages.notification.title}</BackLink>}
        />
        <DayBar day={day} />
        <DayContent day={day} />
        <div className="flex flex-wrap gap-x-6">
          <Button asChild variant="link" size="inline">
            <Link
              to="/reports/sales"
              search={{ by: 'document', period: `${day}..${day}` }}
            >
              {messages.report.titles.sales}
            </Link>
          </Button>
          {managesBrand(brand) ? (
            <Button asChild variant="link" size="inline">
              <Link to="/settings/daily-summary">{texts.change}</Link>
            </Button>
          ) : null}
        </div>
      </section>
    </RoleOnly>
  )
}

function DayBar({ day }: { day: string }) {
  return (
    <nav
      aria-label={messages.payAdjustment.day}
      className="flex max-w-xl items-center justify-between gap-2"
    >
      <Button asChild variant="outline" className={arrowClasses}>
        <Link
          to="/daily-summary"
          search={{ day: moveDay(day, -1) }}
          replace
          aria-label={texts.before}
        >
          <ChevronLeft aria-hidden className="size-6" />
        </Link>
      </Button>
      <p className="title min-w-0 text-balance text-center text-2xl">{nameDay(day)}</p>
      {day < today() ? (
        <Button asChild variant="outline" className={arrowClasses}>
          <Link
            to="/daily-summary"
            search={{ day: moveDay(day, 1) }}
            replace
            aria-label={texts.after}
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

function DayContent({ day }: { day: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data, error, refetch } = useQuery({
    queryKey: ['notifications', 'summary', brand.id, day],
    queryFn: () => getDailySummary(client, brand.id, day),
  })
  if (error) return <RetryMessage error={error} onRetry={refetch} />
  if (!data) return <Loading />
  if (data.length === 0) return <p className="text-muted-foreground">{texts.empty}</p>
  return parts.map((part) => (
    <PartLines
      key={part}
      part={part}
      day={day}
      lines={data.filter((line) => line.part === part)}
    />
  ))
}

type PartLinesProps = { part: SummaryPart; day: string; lines: SummaryLine[] }

function PartLines({ part, day, lines }: PartLinesProps) {
  if (lines.length === 0) return null
  return (
    <AmountList title={texts.parts[part]} empty={texts.empty}>
      {lines.map((line) => (
        <AmountLine
          key={line.line}
          name={texts.lines[line.line]}
          page={linePage(line.line, day)}
          {...writeAmounts(line)}
        />
      ))}
    </AmountList>
  )
}
