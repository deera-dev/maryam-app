import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { useSettled } from '@/shared/use-settled'
import type { FabricDirectory } from './fabric-directory'
import type { ReceiveForm } from './receive-fields'
import { previewReceipt } from './receive-requests'
import { readTypedReceipt } from './receive-rules'

type PurchaseTotalProps = { form: ReceiveForm; fabrics: FabricDirectory }

export function PurchaseTotal({ form, fabrics }: PurchaseTotalProps) {
  const client = useClient()
  const { lines } = readTypedReceipt(form.watch(), fabrics)
  const settled = useSettled(JSON.stringify(lines))
  const total = useQuery({
    queryKey: ['purchase-total', settled],
    queryFn: () => previewReceipt(client, JSON.parse(settled)),
    enabled: settled !== '[]',
    placeholderData: keepPreviousData,
  })

  const shown = lines.length > 0 ? total.data : undefined
  const { yards = 0, panels = 0, total_price = 0 } = shown ?? {}
  const quantity = [
    panels > 0 && yards === 0 ? null : formatQuantity(yards, 'yard'),
    panels > 0 ? formatQuantity(panels, 'panel') : null,
  ]
  return (
    <>
      <span className="font-semibold">
        {messages.receiveFabric.total.replace(
          '{quantity}',
          quantity.filter(Boolean).join(' · '),
        )}
      </span>
      <span className="title break-words text-2xl">{formatRupiah(total_price)}</span>
    </>
  )
}
