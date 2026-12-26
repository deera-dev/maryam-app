import { messages } from '@/shared/messages'
import { GoodsByModel } from '@/shared/stock/goods-by-model'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import { useAskedGoods } from './use-asked-goods'

const texts = messages.delivery

type SentModelsProps = {
  originId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function SentModels({ originId, value, error, onChange }: SentModelsProps) {
  const { asked, goodsAt } = useAskedGoods()
  return (
    <GoodsByModel
      value={value}
      onChange={onChange}
      itemsQuery={goodsAt(originId)}
      asked={asked}
      fillText={texts.sendAll}
      fillAllText={texts.sendEverything}
    >
      {(pick) => (
        <StockModelPicker modelId="" inStockAt={originId} error={error} {...pick} />
      )}
    </GoodsByModel>
  )
}
