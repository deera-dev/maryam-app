import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { receiptPrinter, sendReceipt } from '@/shared/print/receipt/receipt-printer'
import { receiptBrandQuery } from './receipt-brand'
import { writeSaleReceipt } from './receipt-text'
import { getSale, saleKey } from './sale-requests'

const texts = messages.receipt

export function usePrintAfterSale() {
  const client = useClient()
  const queries = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return async (saleId: string) => {
    if (!receiptPrinter.isReady()) return
    let number = ''
    try {
      const [sale, shop] = await Promise.all([
        queries.fetchQuery({
          queryKey: saleKey(saleId),
          queryFn: () => getSale(client, saleId),
        }),
        queries.fetchQuery(receiptBrandQuery(client, brand)),
      ])
      if (!sale) return
      number = sale.document_number
      await sendReceipt((columns) => writeSaleReceipt(sale, shop, columns), {
        mayAsk: false,
      })
      toast(texts.sent)
    } catch {
      toast.error(texts.notSent.replace(' {number}', number && ` ${number}`), {
        description: messages.error.receiptPrinterAway,
        action: {
          label: texts.see,
          onClick: () => navigate({ to: '/print/sales/$saleId', params: { saleId } }),
        },
      })
    }
  }
}
