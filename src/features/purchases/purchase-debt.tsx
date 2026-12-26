import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { getPurchaseDebt } from '@/shared/debts/debt-requests'
import { DebtBadge, PayLink } from '@/shared/debts/debt-table'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const texts = messages.debt

export function PurchaseDebt({ purchaseId }: { purchaseId: string }) {
  const client = useClient()
  const { data: debt } = useQuery({
    queryKey: ['purchases', 'debt', purchaseId],
    queryFn: () => getPurchaseDebt(client, purchaseId),
  })
  if (!debt) return null
  return (
    <section aria-label={texts.short} className="panel flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground">{texts.remaining}</span>
        <DebtBadge debt={debt} />
      </div>
      <span className="title text-2xl">{formatRupiah(debt.remaining)}</span>
      {debt.payments.length > 0 ? (
        <ul aria-label={texts.payments}>
          {debt.payments.map((payment) => (
            <li key={payment.id} className="flex flex-wrap gap-x-2 border-t py-3">
              <span className="font-semibold">{formatRupiah(payment.amount)}</span>
              <span className="text-muted-foreground">{formatDay(payment.paid_on)}</span>
              <Button asChild variant="link" size="inline">
                <Link
                  to="/finance/debts/payments/$paymentId"
                  params={{ paymentId: payment.id }}
                >
                  {payment.document_number}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {debt.remaining > 0 ? (
        <PayLink debtId={debt.id} supplierId={debt.supplier_id} label={texts.payTitle} />
      ) : null}
    </section>
  )
}
