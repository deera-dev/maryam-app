import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { listStockMovements } from '@/shared/stock/movement-queries'
import { MovementRow } from '@/shared/stock/movement-row'
import { formatPieces, formatSets } from '@/shared/stock/stock-lines'
import { stockKeepers } from '@/shared/stock/stock-roles'
import { useMovementFilters } from '@/shared/stock/use-movement-filters'
import { Button } from '@/shared/ui/button'
import { ProductMinimums } from './product-minimums'
import { StockPlaces } from './stock-places'
import { countInTransit, getProductStock } from './stock-requests'

const texts = messages.stock
const { code: _code, ...sorts } = messages.stockMovement.sorts

export function ProductStock({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useMovementFilters()
  const stock = useQuery({
    queryKey: ['stock', 'model', modelId],
    queryFn: () => getProductStock(client, modelId),
  })
  const inTransit = useQuery({
    queryKey: ['stock', 'in-transit', modelId],
    queryFn: () => countInTransit(client, modelId),
  })

  if (!stock.data) {
    return stock.isError ? (
      <RetryMessage error={stock.error} onRetry={() => stock.refetch()} />
    ) : (
      <Loading />
    )
  }
  const { quantity, set_count, places } = stock.data
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        {places.length > 1 ? (
          <p className="title text-2xl">
            {`${formatPieces(quantity)} · ${formatSets(set_count)}`}
          </p>
        ) : null}
        {inTransit.data ? (
          <p className="font-semibold">
            {texts.inTransit.replace('{pieces}', formatPieces(inTransit.data))}
          </p>
        ) : null}
        <ProductMinimums modelId={modelId} />
        <StockPlaces places={places} />
        {holdsRole(brand, stockKeepers) ? (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/stock/openings/new" search={{ model: modelId }}>
                {messages.openingStock.add}
              </Link>
            </Button>
            {managesBrand(brand) ? (
              <Button asChild variant="outline">
                <Link to="/products/$modelId/minimums" params={{ modelId }}>
                  {messages.productMinimum.set}
                </Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <section aria-labelledby="movements" className="flex max-w-xl flex-col gap-3">
        <h2 id="movements" className="title text-2xl">
          {messages.stockMovement.title}
        </h2>
        <RecordRows
          label={messages.stockMovement.title}
          empty={messages.stockMovement.empty}
          queryKey={['stock', 'movements', brand.id, 'of-model', modelId]}
          searchLabel={messages.stockMovement.searchDocument}
          sorts={sorts}
          filters={filters}
          loadPage={(page) =>
            listStockMovements(client, brand.id, page, { only_product_model_id: modelId })
          }
        >
          {(movement) => <MovementRow movement={movement} />}
        </RecordRows>
      </section>
    </div>
  )
}
