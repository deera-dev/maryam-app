import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { getModelCode } from '@/shared/product-models/model-queries'
import { formatPieces } from './stock-lines'
import { listStockModels } from './stock-queries'

type StockModelPickerProps = {
  modelId: string
  label?: string
  inStockAt?: string
  picked?: readonly string[]
  error?: string | undefined
  onPick: (modelId: string) => void
}

export function StockModelPicker(props: StockModelPickerProps) {
  const { modelId, label = messages.cutting.code, inStockAt, picked, error } = props
  const client = useClient()
  const { brand } = useCurrentStaff()
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
    enabled: modelId !== '',
  })

  return (
    <PickerField
      name="pick-stock-model"
      label={label}
      title={messages.productModel.pick}
      searchLabel={messages.stock.searchCode}
      chosen={(modelId && model.data?.code) || null}
      error={error}
      queryKey={['stock', 'models', brand.id, inStockAt ?? '']}
      loadPage={(page) =>
        listStockModels(client, brand.id, { ...page, in_stock_at: inStockAt })
      }
      picked={picked}
      onPick={({ id }) => props.onPick(id)}
    >
      {({ code, period_label, main_fabric_name, quantity }) => (
        <>
          <span className="break-words font-bold">
            {[code, period_label].filter(Boolean).join(' · ')}
          </span>
          <span className="break-words text-muted-foreground">
            {`${main_fabric_name} · ${formatPieces(quantity)}`}
          </span>
        </>
      )}
    </PickerField>
  )
}
