import { useQuery } from '@tanstack/react-query'
import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { formatRupiah } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { getModelCode } from '@/shared/product-models/model-queries'
import { RetryMessage } from '@/shared/retry-message'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { PieceFields } from './piece-fields'
import { PriceFields } from './price-fields'
import { addLines, saleLines, shortages, sizesInUse } from './sale-lines'
import { colorsOf, type SalePlace, sellableItemsQuery, sizesOf } from './sellable-items'
import { SetFields } from './set-fields'
import type { TypedModel } from './typed-goods'

const texts = messages.saleGoods

type SoldModelProps = {
  modelId: string
  place: SalePlace
  typed: TypedModel
  onChange: (typed: TypedModel) => void
  onRemove: () => void
}

export function SoldModel(props: SoldModelProps) {
  const { modelId, place, typed, onChange, onRemove } = props
  const client = useClient()
  const [asksPieces, setAsksPieces] = useState(Object.keys(typed.pieces).length > 0)
  const [asksPrices, setAsksPrices] = useState(Object.keys(typed.prices).length > 0)
  const model = useQuery({
    queryKey: ['product_models', 'chosen', modelId],
    queryFn: () => getModelCode(client, modelId),
  })
  const listed = useQuery(sellableItemsQuery(client, modelId, place))
  const items = listed.data ?? []
  const code = model.data?.code ?? messages.cutting.code
  const hasSets = colorsOf(items).length > 1
  const missing = shortages(typed, items)
  const total = addLines(saleLines(typed, items))
  const unpriced = sizesInUse(typed, items).filter(({ price }) => price === null)
  const pricedSizes = asksPrices ? sizesOf(items) : unpriced

  return (
    <section
      aria-label={code}
      className="flex min-w-0 flex-col items-start gap-4 border-t pt-5"
    >
      <h2 className="title max-w-full break-words text-2xl">{code}</h2>
      {listed.isError && !listed.data ? (
        <RetryMessage error={listed.error} onRetry={() => listed.refetch()} />
      ) : null}
      {listed.isPending ? <Loading /> : null}
      {hasSets ? (
        <SetFields
          sizes={sizesOf(items)}
          typed={typed}
          missing={missing}
          onChange={onChange}
        />
      ) : null}
      {asksPieces || !hasSets ? (
        <PieceFields items={items} typed={typed} missing={missing} onChange={onChange} />
      ) : null}
      {pricedSizes.length > 0 ? (
        <PriceFields sizes={pricedSizes} typed={typed} onChange={onChange} />
      ) : null}
      {total.pieces > 0 ? (
        <p className="font-bold">
          {[formatPieces(total.pieces), formatRupiah(total.price)].join(' · ')}
        </p>
      ) : null}
      <span className="flex flex-wrap gap-2">
        {hasSets && !asksPieces ? (
          <Button variant="outline" size="sm" onClick={() => setAsksPieces(true)}>
            <Plus aria-hidden className="size-5" />
            {texts.addPieces}
          </Button>
        ) : null}
        {asksPrices ? null : (
          <Button variant="outline" size="sm" onClick={() => setAsksPrices(true)}>
            {texts.changePrice}
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={onRemove}>
          <X aria-hidden className="size-5" />
          {messages.cutting.removeFabric.replace('{name}', code)}
        </Button>
      </span>
    </section>
  )
}
