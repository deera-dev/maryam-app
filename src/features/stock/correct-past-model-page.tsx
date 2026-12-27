import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { PastModelFields, pastModelLabels, pastModelRules } from './past-model-fields'

const texts = messages.pastModel

async function getPastModel(client: AppClient, modelId: string) {
  const { data, error } = await client
    .from('product_models')
    .select('code, cutter_id, sequence_number, main_fabric_id, cut_on, note')
    .eq('id', modelId)
    .maybeSingle()
  if (error) throw error
  return data
}

type PastModel = NonNullable<Awaited<ReturnType<typeof getPastModel>>>

export function CorrectPastModelPage() {
  return (
    <RoleOnly title={texts.correct} roles={[]}>
      <OpenedModel />
    </RoleOnly>
  )
}

function OpenedModel() {
  const { modelId = '' } = useParams({ strict: false })
  const client = useClient()
  const model = useQuery({
    queryKey: ['product_models', 'past', modelId],
    queryFn: () => getPastModel(client, modelId),
  })
  if (model.data === undefined) {
    return model.isError ? (
      <RetryPage error={model.error} onRetry={() => model.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return model.data === null ? (
    <ScreenMessage
      title={messages.settings.notFound}
      back={<BackLink to="/products">{messages.product.title}</BackLink>}
    />
  ) : (
    <ScreenMessage
      title={texts.correct}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {model.data.code}
        </BackLink>
      }
    >
      <CorrectionForm modelId={modelId} model={model.data} />
    </ScreenMessage>
  )
}

function CorrectionForm({ modelId, model }: { modelId: string; model: PastModel }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'past_model', recordId: modelId }}
      rules={pastModelRules}
      labels={pastModelLabels}
      duplicate={{ field: 'sequence_number', message: texts.duplicate }}
      load={async () => ({
        cutter_id: model.cutter_id,
        sequence_number: String(model.sequence_number),
        main_fabric_id: model.main_fabric_id,
        cut_on: model.cut_on,
        note: model.note ?? '',
      })}
      save={async (values, draft) => {
        const { error } = await client.rpc('correct_past_model', {
          product_model_id: modelId,
          ...values,
          ...draft,
        })
        if (error) throw error
      }}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/products/$modelId',
          params: { modelId },
          search: { tab: 'cut' },
          replace: true,
        })
      }}
    >
      {(form) => (
        <>
          <p>{texts.correctBody}</p>
          <PastModelFields form={form} />
        </>
      )}
    </DraftForm>
  )
}
