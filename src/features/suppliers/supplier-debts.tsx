import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { listDebts } from './supplier-requests'

const texts = messages.supplier

export function SupplierDebts({ supplierId }: { supplierId: string }) {
  const client = useClient()
  const debts = useQuery({
    queryKey: ['suppliers', 'debts', supplierId],
    queryFn: () => listDebts(client, supplierId),
  })

  if (debts.data === undefined) {
    return debts.isError ? (
      <RetryMessage error={debts.error} onRetry={() => debts.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (debts.data.length === 0) return <p className="py-4">{texts.noDebt}</p>
  return (
    <ul aria-label={texts.debt} className="panel max-w-md px-4">
      {debts.data.map(({ id, document_number, amount, due_date }) => (
        <li key={id} className="flex flex-col gap-1 border-b py-4 last:border-b-0">
          <span className="font-bold text-2xl">{formatRupiah(amount)}</span>
          <span className="text-muted-foreground">
            {[document_number, texts.due.replace('{date}', formatDay(due_date))].join(
              ' · ',
            )}
          </span>
        </li>
      ))}
    </ul>
  )
}
