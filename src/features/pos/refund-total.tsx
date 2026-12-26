import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { previewReturn } from './return-requests'
import { toReturnedItems } from './return-rules'

type RefundTotalProps = { saleId: string; items: string }

export function RefundTotal({ saleId, items }: RefundTotalProps) {
  const client = useClient()
  const coming = toReturnedItems(items)
  const refund = useQuery({
    queryKey: ['sales', 'refund', saleId, coming],
    queryFn: () => previewReturn(client, saleId, coming),
    enabled: coming.length > 0,
    placeholderData: keepPreviousData,
  })
  return (
    <>
      <span className="font-semibold">{messages.salesReturn.moneyBack}</span>
      <span className="title text-2xl">
        {formatRupiah(coming.length > 0 ? (refund.data ?? 0) : 0)}
      </span>
    </>
  )
}
