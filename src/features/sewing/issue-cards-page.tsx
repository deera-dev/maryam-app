import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { issueRules, noBundles } from './bundle-rules'
import { BundlesField } from './bundles-field'
import { levelChoices } from './level-choices'
import { getModelToSew, issueCards, type ModelToSew } from './model-requests'
import { sewingStaff } from './sewing-roles'

const texts = messages.issueCards

const labels = {
  taken_on: texts.day,
  wage_level: texts.level,
  bundles: texts.bundles,
}

export function IssueCardsPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingStaff}>
      <OpenForm />
    </RoleOnly>
  )
}

function OpenForm() {
  const client = useClient()
  const { modelId = '' } = useParams({ strict: false })
  const model = useQuery({
    queryKey: ['sewing_cards', 'model', modelId],
    queryFn: () => getModelToSew(client, modelId),
  })

  if (model.isError && model.data === undefined) {
    return <RetryPage error={model.error} onRetry={() => model.refetch()} />
  }
  if (model.data === undefined) return <LoadingPage />
  if (model.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/sewing">{messages.sewing.title}</BackLink>}
      />
    )
  }
  const back = (
    <BackLink to="/sewing/$modelId" params={{ modelId }}>
      {model.data.code}
    </BackLink>
  )
  return (
    <ScreenMessage title={texts.title} back={back}>
      <IssueForm model={model.data} />
    </ScreenMessage>
  )
}

function IssueForm({ model }: { model: ModelToSew }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sewing_cards', recordId: model.id }}
      rules={issueRules}
      labels={labels}
      describe={{ bundles: () => texts.typedBundles }}
      load={async () => ({
        taken_on: today(),
        wage_level: model.wage_level ?? '',
        bundles: noBundles,
      })}
      save={(values, draft) => issueCards(client, model.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/print/sewing-cards',
          search: { model: model.id, new: true },
          replace: true,
        })
      }}
    >
      {({ control, register, formState: { errors } }) => (
        <>
          <FormField
            label={texts.day}
            type="date"
            min={model.cut_on}
            max={today()}
            error={errors.taken_on?.message}
            {...register('taken_on')}
          />
          {model.wage_level ? null : (
            <SelectField
              label={texts.level}
              hint={texts.levelHint}
              choices={levelChoices}
              error={errors.wage_level?.message}
              {...register('wage_level')}
            />
          )}
          <Controller
            control={control}
            name="bundles"
            render={({ field, fieldState }) => (
              <BundlesField
                model={model}
                value={field.value}
                error={fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
        </>
      )}
    </DraftForm>
  )
}
