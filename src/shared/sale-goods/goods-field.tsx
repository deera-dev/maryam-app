import { messages } from '@/shared/messages'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import type { SalePlace } from './sellable-items'
import { SoldModel } from './sold-model'
import { nothingTyped, readTypedGoods, type TypedGoods } from './typed-goods'

type GoodsFieldProps = {
  place: SalePlace
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function GoodsField({ place, value, error, onChange }: GoodsFieldProps) {
  const typed = readTypedGoods(value)
  const chosen = Object.keys(typed)
  const write = (next: TypedGoods) => onChange(JSON.stringify(next))

  function remove(modelId: string) {
    const { [modelId]: _removed, ...rest } = typed
    write(rest)
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {Object.entries(typed).map(([modelId, model]) => (
        <SoldModel
          key={modelId}
          modelId={modelId}
          place={place}
          typed={model}
          onChange={(next) => write({ ...typed, [modelId]: next })}
          onRemove={() => remove(modelId)}
        />
      ))}
      <StockModelPicker
        modelId=""
        label={chosen.length > 0 ? messages.delivery.addModel : messages.cutting.code}
        inStockAt={place.locationId}
        error={error}
        picked={chosen}
        onPick={(id) =>
          typed[id] ? remove(id) : write({ ...typed, [id]: nothingTyped })
        }
      />
    </div>
  )
}
