import { useQueryClient } from '@tanstack/react-query'
import { Controller } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { SelectField } from '@/shared/ui/select-field'
import { loadSummarySettings, saveSummarySettings } from './summary-requests'
import { readParts, summaryRules, timeChoices } from './summary-rules'

const texts = messages.dailySummary
const refreshed = ['notifications', 'history']

export function SummarySettingsPage() {
  return (
    <RoleOnly title={texts.title}>
      <section className="flex flex-col gap-4 pb-6">
        <ScreenHeader
          title={texts.title}
          back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        />
        <SummaryForm />
      </section>
    </RoleOnly>
  )
}

function SummaryForm() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'daily_summary', recordId: brand.id }}
      rules={summaryRules}
      labels={{ send_time: texts.time, parts: texts.chosenParts }}
      load={() => loadSummarySettings(client, brand.id)}
      save={(values, draft) => saveSummarySettings(client, brand.id, values, draft)}
      onSaved={() =>
        Promise.all(
          refreshed.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
        )
      }
    >
      {({ register, control }) => (
        <>
          <SelectField
            label={texts.time}
            hint={texts.timeHint}
            choices={timeChoices}
            {...register('send_time')}
          />
          <Controller
            control={control}
            name="parts"
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-2">
                <ChoiceChips
                  label={texts.chosenParts}
                  hint={texts.partsHint}
                  options={toOptions(texts.parts)}
                  chosen={readParts(field.value)}
                  onChange={(parts) => field.onChange(parts.join())}
                />
                {fieldState.error ? (
                  <p role="alert" className="text-destructive">
                    {fieldState.error.message}
                  </p>
                ) : null}
              </div>
            )}
          />
        </>
      )}
    </DraftForm>
  )
}
