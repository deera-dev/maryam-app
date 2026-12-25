import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { formatPieces, formatSets } from '@/shared/stock/stock-lines'
import { stockReaders } from '@/shared/stock/stock-roles'
import { Tabs } from '@/shared/ui/tabs'
import { MovementRow } from './movement-row'
import { StockPlaces } from './stock-places'
import { countInTransit, getProductStock, listStockMovements } from './stock-requests'

const texts = messages.stock

export function ProductStockPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <OpenStock />
    </RoleOnly>
  )
}

function OpenStock() {
  const client = useClient()
  const { modelId = '' } = useParams({ strict: false })
  const stock = useQuery({
    queryKey: ['stock', 'model', modelId],
    queryFn: () => getProductStock(client, modelId),
  })
  const inTransit = useQuery({
    queryKey: ['stock', 'in-transit', modelId],
    queryFn: () => countInTransit(client, modelId),
  })
  const back = <BackLink to="/stock">{texts.title}</BackLink>

  if (stock.data === undefined) {
    return stock.isError ? (
      <RetryPage error={stock.error} onRetry={() => stock.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (stock.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  const { code, period_name, main_fabric_name, quantity, set_count, places } = stock.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={code} isRecord back={back}>
        <p>{`${main_fabric_name} · ${messages.productModel.period} ${period_name}`}</p>
        <p className="font-bold">{`${formatPieces(quantity)} · ${formatSets(set_count)}`}</p>
        {inTransit.data ? (
          <p>{texts.inTransit.replace('{pieces}', formatPieces(inTransit.data))}</p>
        ) : null}
      </ScreenHeader>
      <Tabs
        tabs={[
          { id: 'stock', label: texts.short, content: <StockPlaces places={places} /> },
          {
            id: 'movements',
            label: messages.stockMovement.short,
            content: <MovementsOfModel modelId={modelId} />,
          },
        ]}
      />
    </section>
  )
}

function MovementsOfModel({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return (
    <RecordRows
      label={messages.stockMovement.title}
      empty={messages.stockMovement.empty}
      queryKey={['stock', 'movements', brand.id, 'of-model', modelId]}
      loadPage={(after_id) =>
        listStockMovements(client, brand.id, {
          only_product_model_id: modelId,
          after_id,
          page_size: pageSize,
        })
      }
    >
      {(movement) => <MovementRow movement={movement} />}
    </RecordRows>
  )
}
