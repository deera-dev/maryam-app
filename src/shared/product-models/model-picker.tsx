import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { getModelCode, listProductModels } from './model-queries'

const noFilters = { dates: [], cutters: [], fabrics: [], sizes: [], statuses: [] }

type ModelPickerProps = {
  modelId: string
  error?: string | undefined
  onPick: (modelId: string) => void
}

export function ModelPicker({ modelId, error, onPick }: ModelPickerProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
    enabled: modelId !== '',
  })

  return (
    <PickerField
      name="pick-model"
      label={messages.cutting.code}
      title={messages.productModel.pick}
      searchLabel={messages.productModel.search}
      chosen={(modelId && model.data?.code) || null}
      error={error}
      queryKey={['product_models', brand.id]}
      loadPage={(page) =>
        listProductModels(client, brand.id, {
          ...page,
          sort: 'newest',
          chosen: noFilters,
        })
      }
      onPick={({ id }) => onPick(id)}
    >
      {({ code, period_label, main_fabric_name, cut_on }) => (
        <>
          <span className="break-words font-bold">
            {[code, period_label].filter(Boolean).join(' · ')}
          </span>
          <span className="break-words text-muted-foreground">
            {`${main_fabric_name} · ${formatDay(cut_on)}`}
          </span>
        </>
      )}
    </PickerField>
  )
}
