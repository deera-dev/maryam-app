import { messages } from '@/shared/messages'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { ProblemReport } from './report-requests'

const texts = messages.problemReport
const looks = { new: 'pending', in_progress: 'inProgress', done: 'done' } as const

export function ReportStatusBadge({ status }: Pick<ProblemReport, 'status'>) {
  return <StatusBadge status={looks[status]} label={texts.statuses[status]} />
}

export function nameReport({
  reporter_name,
  source,
}: Pick<ProblemReport, 'reporter_name' | 'source'>) {
  return texts.from.replace('{name}', reporter_name ?? texts.sources[source])
}
