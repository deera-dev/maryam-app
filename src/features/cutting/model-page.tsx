import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { RecordHistory } from '@/shared/history/record-history'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { ModelContent } from './model-content'
import { ModelCost } from './model-cost'
import { modelHistoryTables } from './model-history'
import { modelReaders } from './model-names'
import { getProductModel, getProductModelCost } from './model-requests'
import { ModelSupplies } from './model-supplies'

const texts = messages.productModel

export function ModelPage() {
  return (
    <RoleOnly title={texts.title} roles={modelReaders}>
      <OpenModel />
    </RoleOnly>
  )
}

function OpenModel() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { modelId = '' } = useParams({ strict: false })
  const model = useQuery({
    queryKey: ['product_models', 'detail', modelId],
    queryFn: () => getProductModel(client, modelId),
  })
  const { data: cost } = useQuery({
    queryKey: ['product_models', 'cost', modelId],
    queryFn: () => getProductModelCost(client, modelId),
  })
  const back = <BackLink to="/models">{texts.title}</BackLink>

  if (model.data === undefined) {
    return model.isError ? (
      <RetryMessage error={model.error} onRetry={() => model.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (model.data === null) {
    return <ScreenMessage title={messages.settings.notFound}>{back}</ScreenMessage>
  }
  const { code, period_name, voided_at, archived_at } = model.data
  return (
    <section className="flex flex-col gap-5 py-4">
      {back}
      <div className="flex flex-col items-start gap-2">
        <h1 className="max-w-full break-words font-extrabold text-2xl">{code}</h1>
        <p className="text-muted-foreground">{`${texts.period} ${period_name}`}</p>
        {voided_at ? <StatusBadge status="voided" /> : null}
        {archived_at && !voided_at ? (
          <StatusBadge status="draft" label={messages.settings.status.archived} />
        ) : null}
      </div>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <ModelContent model={model.data} />,
          },
          ...(holdsRole(brand, ['finance'])
            ? [
                {
                  id: 'supplies',
                  label: messages.supply.title,
                  content: <ModelSupplies model={model.data} />,
                },
              ]
            : []),
          ...(cost
            ? [
                {
                  id: 'cost',
                  label: messages.productModelCost.title,
                  content: <ModelCost cost={cost} />,
                },
              ]
            : []),
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="product_models"
                recordId={modelId}
                tables={modelHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
