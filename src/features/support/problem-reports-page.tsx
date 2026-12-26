import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatMoment } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { BackLink } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listReports, type ProblemReport } from './report-requests'
import { ReportStatusBadge } from './report-status'
import { reportFile, reportTable } from './report-table'

const texts = messages.problemReport

const filters = [
  { id: 'statuses' as const, label: texts.status, options: toOptions(texts.statuses) },
  { id: 'sources' as const, label: texts.source, options: toOptions(texts.sources) },
  { id: 'dates' as const, label: texts.day, options: [], isDates: true },
]

export function ProblemReportsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const isManager = managesBrand(brand)

  return (
    <ListScreen
      key={brand.id}
      screen="problem-reports"
      icon="clipboard"
      title={isManager ? texts.title : texts.mine}
      back={
        isManager ? undefined : (
          <BackLink to="/account">{messages.account.title}</BackLink>
        )
      }
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['problem_reports', 'list', brand.id]}
      loadPage={(page) => listReports(client, brand.id, page)}
      empty={texts.empty}
      table={reportTable}
      file={reportFile}
      action={
        isManager ? (
          <Button asChild className="sm:self-start">
            <Link to="/problem-reports/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(report) => <ReportRow report={report} />}
    </ListScreen>
  )
}

function ReportRow({ report }: { report: ProblemReport }) {
  return (
    <Link
      to="/problem-reports/$reportId"
      params={{ reportId: report.id }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <span className="line-clamp-3 max-w-full break-words font-bold text-lg leading-tight tracking-tight">
          {report.description}
        </span>
        <span className="max-w-full break-words text-muted-foreground">
          {joinFacts([
            report.reporter_name,
            texts.sources[report.source],
            formatMoment(report.created_at),
          ])}
        </span>
        <ReportStatusBadge status={report.status} />
      </span>
    </Link>
  )
}
