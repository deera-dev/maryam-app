import { useQuery } from '@tanstack/react-query'
import { useParams, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { cutReaders } from '@/shared/product-models/model-roles'
import { productionReaders } from '@/shared/production/stages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { stockReaders } from '@/shared/stock/stock-roles'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { CopyDetails } from './copy-details'
import { getProductCosts } from './cost-requests'
import { FirstStep } from './first-step'
import { ModelCost } from './model-cost'
import { modelHistoryTables } from './model-history'
import { ProductCut } from './product-cut'
import { ProductFacts } from './product-facts'
import { productOpeners, productReaders } from './product-roles'
import { ProductStages } from './product-stages'
import { ProductStock } from './product-stock'
import { useJourney } from './use-journey'
import { useProduct } from './use-product'

const texts = messages.product

export function ProductPage() {
  const { modelId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.title} roles={productOpeners}>
      <OpenProduct key={modelId} modelId={modelId} />
    </RoleOnly>
  )
}

function OpenProduct({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { tab }: { tab?: string } = useSearch({ strict: false })
  const product = useProduct(modelId)
  const journey = useJourney(modelId)
  const cost = useQuery({
    queryKey: ['product_costs', 'model', modelId],
    queryFn: () => getProductCosts(client, modelId),
  })
  const back = holdsRole(brand, productReaders) ? (
    <BackLink to="/products">{texts.title}</BackLink>
  ) : (
    <BackLink to="/production">{messages.production.title}</BackLink>
  )

  if (product.data === undefined || cost.isPending || journey.isLoading) {
    return product.isError ? (
      <RetryPage error={product.error} onRetry={() => product.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (product.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  const { code, period_name, main_fabric_name, voided_at, archived_at } = product.data
  const tabs = [
    {
      id: 'stages',
      label: messages.production.stage,
      content: <ProductStages modelId={modelId} />,
      isShown: holdsRole(brand, productionReaders) && voided_at === null,
    },
    {
      id: 'stock',
      label: messages.stock.short,
      content: <ProductStock modelId={modelId} />,
      isShown: holdsRole(brand, stockReaders) && voided_at === null,
    },
    {
      id: 'cut',
      label: messages.productModel.title,
      content: <ProductCut modelId={modelId} />,
      isShown: holdsRole(brand, cutReaders),
    },
    {
      id: 'cost',
      label: messages.productModelCost.title,
      content: cost.data ? <ModelCost modelId={modelId} cost={cost.data} /> : null,
      isShown: Boolean(cost.data),
    },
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
      isShown: true,
    },
  ]
  const shown = tabs.filter(({ isShown }) => isShown)
  return (
    <section className="flex flex-col gap-5 pb-6">
      <ScreenHeader title={code} isRecord back={back}>
        <p>{`${main_fabric_name} · ${messages.productModel.period} ${period_name}`}</p>
        {voided_at ? <StatusBadge status="voided" /> : null}
        {archived_at && !voided_at ? (
          <StatusBadge status="draft" label={messages.settings.status.archived} />
        ) : null}
        {journey.data && !voided_at ? (
          <FirstStep modelId={modelId} journey={journey.data} />
        ) : null}
      </ScreenHeader>
      <ProductFacts product={product.data} />
      <CopyDetails product={product.data} />
      <Tabs tabs={shown} first={shown.find(({ id }) => id === tab)?.id} />
    </section>
  )
}
