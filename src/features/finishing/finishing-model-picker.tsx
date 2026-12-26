import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { getModelCode } from '@/shared/product-models/model-queries'
import { type FinishingStage, listFinishingModels } from './model-requests'

type FinishingModelPickerProps = {
  modelId?: string
  label?: string
  picked?: readonly string[]
  stages?: FinishingStage[]
  searchesAll?: boolean
  error?: string | undefined
  onPick: (modelId: string) => void
}

const atFinishing: FinishingStage[] = ['at_finishing']

export function FinishingModelPicker(props: FinishingModelPickerProps) {
  const { modelId = '', label = messages.cutting.code, picked, error, onPick } = props
  const { stages = atFinishing, searchesAll = false } = props
  const client = useClient()
  const { brand } = useCurrentStaff()
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
    enabled: modelId !== '',
  })

  return (
    <PickerField
      name="pick-finishing-model"
      label={label}
      title={messages.productModel.pick}
      searchLabel={messages.stock.searchCode}
      chosen={(modelId && model.data?.code) || null}
      error={error}
      queryKey={['finishing', 'picker', brand.id, ...stages]}
      loadPage={(page) =>
        listFinishingModels(client, brand.id, {
          ...page,
          stages: searchesAll && page.search ? [] : stages,
        })
      }
      picked={picked}
      onPick={({ id }) => onPick(id)}
    >
      {({ code, period_label, main_fabric_name, remaining }) => (
        <>
          <span className="break-words font-bold">
            {[code, period_label].filter(Boolean).join(' · ')}
          </span>
          <span className="break-words text-muted-foreground">
            {`${main_fabric_name} · ${messages.finishing.left.replace('{amount}', formatNumber(remaining))}`}
          </span>
        </>
      )}
    </PickerField>
  )
}
