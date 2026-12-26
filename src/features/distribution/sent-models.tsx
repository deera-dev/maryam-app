import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { GoodsByModel } from '@/shared/stock/goods-by-model'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import { listModelItems } from '@/shared/stock/stock-queries'

const texts = messages.delivery

type SentModelsProps = {
  originId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function SentModels({ originId, value, error, onChange }: SentModelsProps) {
  const client = useClient()
  return (
    <GoodsByModel
      value={value}
      onChange={onChange}
      itemsQuery={(modelId) => ({
        queryKey: ['stock', 'items', modelId, originId],
        queryFn: () => listModelItems(client, modelId, originId),
      })}
      fillText={texts.sendAll}
      fillAllText={texts.sendEverything}
    >
      {(pick) => (
        <StockModelPicker modelId="" inStockAt={originId} error={error} {...pick} />
      )}
    </GoodsByModel>
  )
}
