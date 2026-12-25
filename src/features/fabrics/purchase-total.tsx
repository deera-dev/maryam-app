import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { ReceiveForm } from './receive-fields'
import { previewPurchase } from './receive-requests'
import { filledQuantities, type ReceiveOutput } from './receive-rules'

export function PurchaseTotal({ form }: { form: ReceiveForm }) {
  const client = useClient()
  const [colorways, unit, unitPrice] = form.watch(['colorways', 'unit', 'unit_price'])
  const quantities = filledQuantities(colorways).map(({ quantity }) => quantity)
  const purchase = {
    quantities,
    unit: unit as ReceiveOutput['unit'],
    unit_price: Number(unitPrice),
  }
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

  const shown = isComplete ? total.data : undefined
  const fabricUnit = unit === 'panel' ? 'panel' : 'yard'
  return (
    <>
      <span className="font-semibold">
        {messages.receiveFabric.total.replace(
          '{quantity}',
          formatQuantity(shown?.total_quantity ?? 0, fabricUnit),
        )}
      </span>
      <span className="title break-words text-2xl">
        {formatRupiah(shown?.total_price ?? 0)}
      </span>
    </>
  )
}
