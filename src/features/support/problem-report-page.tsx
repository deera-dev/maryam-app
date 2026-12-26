import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { ReportActions } from './report-actions'
import { reportHistoryTables } from './report-history'
import { getReport, type ProblemReport } from './report-requests'
import { nameReport, ReportStatusBadge } from './report-status'

const texts = messages.problemReport

export function ProblemReportPage() {
  const client = useClient()
  const { reportId = '' } = useParams({ strict: false })
  const { brand } = useCurrentStaff()
  const report = useQuery({
    queryKey: ['problem_reports', 'detail', reportId],
    queryFn: () => getReport(client, reportId),
  })
  const back = (
    <BackLink to="/problem-reports">
      {managesBrand(brand) ? texts.title : texts.mine}
    </BackLink>
  )

  if (report.data === undefined) {
    return report.isError ? (
      <RetryPage error={report.error} onRetry={() => report.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (report.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }

  const history = (
    <RecordHistory
      table="problem_reports"
      recordId={reportId}
      tables={reportHistoryTables}
    />
  )
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={nameReport(report.data)} isRecord back={back}>
        <ReportStatusBadge status={report.data.status} />
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <ReportContent report={report.data} />,
          },
          { id: 'history', label: messages.history.title, content: history },
        ]}
      />
    </section>
  )
}

function ReportContent({ report }: { report: ProblemReport }) {
  const { brand } = useCurrentStaff()
  const isWrittenDown = report.source !== 'app'
  return (
    <div className="flex max-w-xl flex-col items-stretch gap-6">
      <p className="panel whitespace-pre-wrap break-words p-5 text-lg">
        {report.description}
      </p>
      {managesBrand(brand) ? <ReportActions report={report} /> : null}
      <Facts
        facts={[
          { label: texts.day, value: formatDayAndTime(report.created_at) },
          { label: texts.reporter, value: report.reporter_name },
          { label: texts.source, value: texts.sources[report.source] },
          {
            label: texts.recordedBy,
            value: isWrittenDown ? report.recorded_by_name : null,
          },
          { label: texts.screen, value: report.screen },
          { label: texts.error, value: report.has_error ? texts.hasError : null },
          { label: texts.device, value: isWrittenDown ? null : report.device },
          { label: texts.version, value: report.app_version },
        ]}
      />
    </div>
  )
}
