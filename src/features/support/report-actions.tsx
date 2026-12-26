import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { type ProblemReport, type ReportStatus, setReportStatus } from './report-requests'

const texts = messages.problemReport

const steps: Record<ReportStatus, { status: ReportStatus; label: string }[]> = {
  new: [
    { status: 'in_progress', label: texts.start },
    { status: 'done', label: texts.finish },
  ],
  in_progress: [{ status: 'done', label: texts.finish }],
  done: [{ status: 'in_progress', label: texts.reopen }],
}

export function ReportActions({ report }: { report: ProblemReport }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: (status: ReportStatus) => setReportStatus(client, report.id, status),
    onSuccess: () => refreshRecords(queryClient),
  })

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {steps[report.status].map(({ status, label }) => (
          <Button
            key={status}
            variant={status === 'done' ? 'default' : 'outline'}
            pending={change.isPending && change.variables === status}
            disabled={change.isPending}
            onClick={() => change.mutate(status)}
          >
            {label}
          </Button>
        ))}
      </div>
      <FormError error={change.error} />
    </div>
  )
}
