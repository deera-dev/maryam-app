import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { FormField } from '@/shared/ui/form-field'
import { CuttingFields } from './cutting-fields'
import { cuttingLabels } from './cutting-form'
import { correctCutting, getCutting, type RecordedCut } from './cutting-requests'
import { rulesFor } from './cutting-rules'
import { toCuttingInput } from './recorded-cut'

const texts = messages.productModel

export function CorrectCuttingPage() {
  const { modelId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.correct} roles={cuttingRecorders}>
      <OpenedCut key={modelId} modelId={modelId} />
    </RoleOnly>
  )
}

function OpenedCut({ modelId }: { modelId: string }) {
  const client = useClient()
  const { data, isError, error, refetch } = useQuery({
    queryKey: ['product_models', 'recorded', modelId],
    queryFn: () => getCutting(client, modelId),
  })
  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/products">{messages.product.title}</BackLink>}
      />
    )
  }
  return (
    <ScreenMessage
      title={texts.correct}
      body={texts.correctBody}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {data.code}
        </BackLink>
      }
    >
      {data.is_voided ? (
        <p>{messages.error.cuttingAlreadyVoided}</p>
      ) : (
        <CorrectionForm cut={data} />
      )}
    </ScreenMessage>
  )
}

function CorrectionForm({ cut }: { cut: RecordedCut }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cutting_correction', recordId: cut.id }}
      rules={rulesFor(cut)}
      labels={cuttingLabels}
      load={async () => toCuttingInput((await getCutting(client, cut.id)) ?? cut)}
      save={(values, draft) => correctCutting(client, cut, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/products/$modelId',
          params: { modelId: cut.id },
          replace: true,
        })
      }}
    >
      {(form) => (
        <>
          <CuttingFields
            form={form}
            known={{
              modelId: cut.id,
              hasFabric: cut.usages.length > 0,
              ...(cut.usages.length > 0 && !cut.is_uncolored
                ? {}
                : { colorwayIds: cut.results.map(({ id }) => id) }),
            }}
          />
          <FormField
            label={messages.void.reason}
            autoComplete="off"
            maxLength={500}
            error={form.formState.errors.reason?.message}
            {...form.register('reason')}
          />
        </>
      )}
    </DraftForm>
  )
}
