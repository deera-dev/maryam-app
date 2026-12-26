import { formatDayAndTime } from '@/shared/format'
import { type FileColumn, fileRows, type ListFile } from '@/shared/list/list-file'
import type { ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { ProblemReport, ReportSort } from './report-requests'
import { ReportStatusBadge } from './report-status'

const texts = messages.problemReport

export const reportTable: ListTable<ProblemReport, ReportSort> = {
  label: texts.description,
  name: ({ description }) => description,
  badge: ({ status }) => <ReportStatusBadge status={status} />,
  page: ({ id }) => ({ to: '/problem-reports/$reportId', params: { reportId: id } }),
  columns: [
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ created_at }) => formatDayAndTime(created_at),
    },
    {
      id: 'reporter',
      label: texts.reporter,
      text: ({ reporter_name }) => reporter_name ?? '',
    },
    { id: 'source', label: texts.source, text: ({ source }) => texts.sources[source] },
  ],
}

const fileColumns: FileColumn<ProblemReport>[] = [
  [texts.day, ({ created_at }) => formatDayAndTime(created_at)],
  [texts.reporter, ({ reporter_name }) => reporter_name],
  [texts.source, ({ source }) => texts.sources[source]],
  [texts.status, ({ status }) => texts.statuses[status]],
  [texts.description, ({ description }) => description],
  [texts.screen, ({ screen }) => screen],
  [texts.version, ({ app_version }) => app_version],
  [texts.device, ({ device }) => device],
]

export const reportFile: ListFile<ProblemReport> = {
  name: texts.title,
  toRows: (rows) => fileRows(fileColumns, rows),
}
