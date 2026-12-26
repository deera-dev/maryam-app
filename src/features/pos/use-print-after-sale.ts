import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { isDismissed } from '@/shared/print/bluetooth'
import { needsOtherPaper } from '@/shared/print/loaded-paper'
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
}

function usePrintSaved() {
  const client = useClient()
  const queries = useQueryClient()
  const { brand } = useCurrentStaff()

  return async <Row extends { document_number: string }>(printed: Printed<Row>) => {
    if (!printsReceiptsAlone()) return
    const { queryKey, load, write } = printed
    const id = queryKey.join('-')
    let number = ''

    const send = async (mayAsk: boolean) => {
      const [row, shop] = await Promise.all([
        queries.fetchQuery({ queryKey, queryFn: load }),
        queries.fetchQuery(receiptBrandQuery(client, brand)),
      ])
      if (!row) return
      number = row.document_number
      if (!mayAsk && needsOtherPaper('receipt')) return warn(texts.paperFirst)
      await sendReceipt(client, (columns) => write(row)(shop, columns), { mayAsk })
      toast(texts.sent)
    }
    const warn = (description: string) =>
      toast.error(texts.notSent.replace(' {number}', number && ` ${number}`), {
        id,
        description,
        duration: Number.POSITIVE_INFINITY,
        action: { label: texts.printAgain, onClick: () => void attempt(true) },
      })
    const attempt = (mayAsk: boolean) =>
      send(mayAsk).catch((error) =>
        warn(isDismissed(error) ? messages.thermalPrinter.none : describeError(error)),
      )
    await attempt(false)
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
    })
}
