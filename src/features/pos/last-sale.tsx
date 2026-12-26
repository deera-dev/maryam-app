import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ReceiptPreview } from '@/shared/print/receipt/receipt-preview'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { PrintReceipt } from './print-receipt'
import { writeSaleReceipt } from './receipt-text'
import { getSale, saleKey } from './sale-requests'
import type { PaidSale } from './sale-rules'

const texts = messages.sale

export function LastSale({
  id,
  total,
  change,
  onDone,
}: PaidSale & { onDone: () => void }) {
  const client = useClient()
  const { data: sale } = useQuery({
    queryKey: saleKey(id),
    queryFn: () => getSale(client, id),
  })
  const saved = texts.lastSaved
    .replace('{number}', sale?.document_number ?? texts.last)
    .replace('{total}', () => formatRupiah(total))

  const page = { to: '/print/sales/$saleId', params: { saleId: id } } as const
  const write = sale ? writeSaleReceipt(sale) : null

  return (
    <section aria-label={texts.last} className="flex flex-col gap-3">
      <div role="status" className="flex flex-col gap-2">
        {change > 0 ? (
          <TotalPanel label={texts.change} total={formatRupiah(change)} />
        ) : null}
        <p className="break-words font-semibold">{saved}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button size="sm" onClick={onDone}>
          {texts.nextBuyer}
        </Button>
        {write ? <PrintReceipt write={write} page={page} /> : null}
        <Button asChild variant="link" size="inline">
          <Link to="/sales/$saleId" params={{ saleId: id }}>
            {texts.open}
          </Link>
        </Button>
      </div>
      {write && sale ? (
        <div className="max-h-48 lg:max-h-64 overflow-y-auto rounded-card">
          <ReceiptPreview
            label={messages.receipt.of.replace('{number}', sale.document_number)}
            write={write}
          />
        </div>
      ) : null}
    </section>
  )
}
