import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { TotalPanel } from '@/shared/ui/total-panel'
import { previewPurchase, type QuantityUnit } from './receive-requests'
import { filledQuantities } from './receive-rules'

type PurchaseTotalProps = {
  colorways: string
  unit: QuantityUnit
  unitPrice: string
  fabricUnit: FabricUnit
}

export function PurchaseTotal(props: PurchaseTotalProps) {
  const client = useClient()
  const quantities = filledQuantities(props.colorways).map(({ quantity }) => quantity)
  const purchase = { quantities, unit: props.unit, unit_price: Number(props.unitPrice) }
  const isComplete =
    purchase.unit_price > 0 &&
    quantities.length > 0 &&
    quantities.every((quantity) => quantity > 0)
  const total = useQuery({
    queryKey: ['purchase-total', purchase],
    queryFn: () => previewPurchase(client, purchase),
    enabled: isComplete,
    placeholderData: keepPreviousData,
  })

  return (
    <p role="status" className="min-h-24">
      {isComplete && total.data ? (
        <TotalPanel
          label={messages.receiveFabric.total.replace(
            '{quantity}',
            formatQuantity(total.data.total_quantity, props.fabricUnit),
          )}
          total={formatRupiah(total.data.total_price)}
        />
      ) : null}
    </p>
  )
}
