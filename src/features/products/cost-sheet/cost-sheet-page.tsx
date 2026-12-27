import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { useCostNames } from '../cost-form/cost-names'
import { buildCostedModels, type CostedModels } from './cost-rows'
import { CostSheetFields } from './cost-sheet-fields'
import { getCostSheet, saveCostSheet } from './cost-sheet-requests'
import { costSheetRules, readCostSheet } from './cost-sheet-rules'

const texts = messages.costSheet

export function CostSheetPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cost_sheet"
      page={{ to: '/products/costs/fill' }}
      listPage={{ to: '/products/costs' }}
      listTitle={messages.productModelCost.title}
      roles="set_cost"
    >
      {(draftId) => <OpenCostSheet draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenCostSheetProps = { draftId: string | undefined }

function OpenCostSheet({ draftId }: OpenCostSheetProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sheet = useQuery({
    queryKey: ['product_costs', 'sheet', brand.id],
    queryFn: () => getCostSheet(client, brand.id),
  })
  const models = useMemo(() => sheet.data && buildCostedModels(sheet.data), [sheet.data])

  if (!models) {
    return sheet.isError ? (
      <RetryMessage error={sheet.error} onRetry={() => sheet.refetch()} />
    ) : (
      <Loading />
    )
  }
  return models.choices.length > 0 ? (
    <CostSheetForm draftId={draftId} models={models} />
  ) : (
    <p>{messages.priceList.noModels}</p>
  )
}

type CostSheetFormProps = OpenCostSheetProps & { models: CostedModels }

function CostSheetForm({ draftId, models }: CostSheetFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const names = useCostNames()
  const known = useMemo(() => ({ models, names }), [models, names])
  const rules = useMemo(() => costSheetRules(known), [known])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cost_sheet', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.table, fabrics: texts.cloth }}
      isWide
      load={async () => ({ rows: '', fabrics: '' })}
      save={({ costs }, draft) => saveCostSheet(client, brand.id, costs, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/products/costs' })
      }}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.count.replace(
            '{amount}',
            String(
              readCostSheet(
                { rows: form.watch('rows'), fabrics: form.watch('fabrics') },
                known,
              ).costs.length,
            ),
          )}
        </span>
      )}
    >
      {(form) => <CostSheetFields form={form} known={known} />}
    </DraftForm>
  )
}
