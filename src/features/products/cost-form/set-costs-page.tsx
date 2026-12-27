import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, seesCosts, useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { formatPieces } from '@/shared/stock/stock-lines'
import { getProductCosts, type ProductCosts, saveProductCosts } from '../cost-requests'
import { CostFields } from './cost-fields'
import { type CostsInput, type CostsOutput, costRules } from './cost-rules'
import { describeItems, writeCostRows } from './typed-costs'
import { useCountedCosts } from './use-counted-costs'

const texts = messages.costForm

function toFields(cost: ProductCosts): CostsInput {
  const { typed } = cost
  return {
    items: writeCostRows(cost),
    known_cost: String(typed?.known_cost ?? ''),
    without_supplies: typed?.without_supplies ? 'yes' : '',
    without_finishing: typed?.without_finishing ? 'yes' : '',
    note: typed?.note ?? '',
  }
}

export function SetCostsPage() {
  const { modelId = '' } = useParams({ strict: false })
  const client = useClient()
  const { brand } = useCurrentStaff()
  const mayEdit = managesBrand(brand) && seesCosts(brand)
  const costs = useQuery({
    queryKey: ['product_costs', 'model', modelId],
    queryFn: () => getProductCosts(client, modelId),
    enabled: mayEdit,
  })

  if (!mayEdit) {
    return <ScreenMessage title={texts.title} body={messages.error.notAllowed} />
  }
  if (costs.data === undefined) {
    return costs.isError ? (
      <RetryPage error={costs.error} onRetry={() => costs.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (costs.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/products/costs">{messages.productModelCost.title}</BackLink>}
      />
    )
  }
  const { code, pieces, main_fabric } = costs.data
  return (
    <ScreenMessage
      title={texts.title}
      body={[code, main_fabric.name, pieces > 0 && formatPieces(pieces)]
        .filter(Boolean)
        .join(' · ')}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {code}
        </BackLink>
      }
    >
      <CostsForm key={modelId} modelId={modelId} saved={costs.data} />
    </ScreenMessage>
  )
}

type CostsFormProps = { modelId: string; saved: ProductCosts }

function CostsForm({ modelId, saved }: CostsFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm<CostsInput, CostsOutput>
      target={{ brandId: brand.id, formName: 'product_costs', recordId: modelId }}
      rules={costRules}
      labels={{
        items: texts.title,
        known_cost: messages.productModelCost.knownShort,
        without_supplies: texts.withoutSupplies,
        without_finishing: texts.withoutFinishing,
        note: messages.purchase.noteShort,
      }}
      describe={{ items: describeItems }}
      isWide
      load={async () => {
        const cost = await getProductCosts(client, modelId)
        return toFields(cost ?? saved)
      }}
      save={(costs, draft) =>
        saveProductCosts(client, modelId, { ...costs, note: costs.note }, draft)
      }
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/products/$modelId',
          params: { modelId },
          search: { tab: 'cost' },
          replace: true,
        })
      }}
      total={(form) => (
        <CountedTotal modelId={modelId} saved={saved} typed={form.watch()} />
      )}
    >
      {(form) => <CostFields modelId={modelId} saved={saved} form={form} />}
    </DraftForm>
  )
}

function CountedTotal({ modelId, saved, typed }: CostsFormProps & { typed: CostsInput }) {
  const { gaps, cost_so_far } = useCountedCosts(modelId, typed, saved)
  return (
    <>
      <span className="font-semibold">
        {gaps.length > 0
          ? messages.productModelCost.soFar
          : messages.productModelCost.production}
      </span>
      <span className="title break-words text-2xl">{formatRupiah(cost_so_far ?? 0)}</span>
    </>
  )
}
