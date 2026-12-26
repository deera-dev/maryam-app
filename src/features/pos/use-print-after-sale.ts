import { useQueryClient } from '@tanstack/react-query'
import { type LinkProps, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { receiptBrandQuery } from '@/shared/print/receipt/receipt-brand'
import type { WriteReceipt } from '@/shared/print/receipt/receipt-parts'
import { printsReceiptsAlone, sendReceipt } from '@/shared/print/receipt/receipt-printer'
import { writeReturnReceipt, writeSaleReceipt } from './receipt-text'
import { getReturn, returnKey } from './return-requests'
import { getSale, saleKey } from './sale-requests'

const texts = messages.receipt

type Printed<Row> = {
  queryKey: string[]
  load: () => Promise<Row | null>
  write: (row: Row) => WriteReceipt
  page: Pick<LinkProps, 'to' | 'params'>
}

function usePrintSaved() {
  const client = useClient()
  const queries = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return async <Row extends { document_number: string }>(printed: Printed<Row>) => {
    if (!printsReceiptsAlone()) return
    const { queryKey, load, write, page } = printed
    let number = ''
    try {
      const [row, shop] = await Promise.all([
        queries.fetchQuery({ queryKey, queryFn: load }),
        queries.fetchQuery(receiptBrandQuery(client, brand)),
      ])
      if (!row) return
      number = row.document_number
      await sendReceipt(client, (columns) => write(row)(shop, columns), { mayAsk: false })
      toast(texts.sent)
    } catch (error) {
      toast.error(texts.notSent.replace(' {number}', number && ` ${number}`), {
        description: describeError(error),
        action: { label: texts.see, onClick: () => navigate(page) },
      })
    }
  }
}

export function usePrintAfterSale() {
  const client = useClient()
  const print = usePrintSaved()
  return (saleId: string) =>
    print({
      queryKey: saleKey(saleId),
      load: () => getSale(client, saleId),
      write: writeSaleReceipt,
      page: { to: '/print/sales/$saleId', params: { saleId } },
    })
}

export function usePrintAfterReturn() {
  const client = useClient()
  const print = usePrintSaved()
  return (returnId: string) =>
    print({
      queryKey: returnKey(returnId),
      load: () => getReturn(client, returnId),
      write: writeReturnReceipt,
      page: { to: '/print/returns/$returnId', params: { returnId } },
    })
}
