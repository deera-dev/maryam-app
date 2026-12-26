import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { recordReport } from './report-requests'
import { ReporterPicker } from './reporter-picker'

const texts = messages.problemReport
const { app: _, ...writtenSources } = texts.sources

const reportRules = z.object({
  source: z.enum(['whatsapp', 'daily_lead']),
  description: z
    .string()
    .trim()
    .min(1, messages.check.required)
    .max(1000, messages.reportProblem.tooLong),
  reporter_id: z.string(),
})

export function NewProblemReportPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="problem_report"
      page={{ to: '/problem-reports/new' }}
      listPage={{ to: '/problem-reports' }}
      listTitle={texts.title}
    >
      {(draftId) => <ReportForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function ReportForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm<z.input<typeof reportRules>, z.output<typeof reportRules>>
      target={{ brandId: brand.id, formName: 'problem_report', recordId: null }}
      draftId={draftId}
      rules={reportRules}
      labels={{
        source: texts.source,
        description: texts.description,
        reporter_id: texts.reporter,
      }}
      load={async () => ({ source: 'whatsapp', description: '', reporter_id: '' })}
      save={(values, draft) => recordReport(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/problem-reports', replace: true })
      }}
    >
      {({ register, control, formState: { errors } }) => (
        <>
          <SwitchField
            label={texts.source}
            choices={toOptions(writtenSources)}
            {...register('source')}
          />
          <TextAreaField
            label={texts.description}
            error={errors.description?.message}
            {...register('description')}
          />
          <Controller
            control={control}
            name="reporter_id"
            render={({ field }) => (
              <ReporterPicker staffId={field.value} onPick={field.onChange} />
            )}
          />
        </>
      )}
    </DraftForm>
  )
}
