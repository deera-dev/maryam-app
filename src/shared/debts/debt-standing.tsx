import { Link } from '@tanstack/react-router'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { DebtPayment } from './debt-requests'
import { DebtBadge, PayLink } from './debt-table'

const texts = messages.debt

type Standing = {
  id: string
  supplier_id: string
  remaining: number
  due_date: string
  payments: DebtPayment[]
}

export function DebtStanding({ debt }: { debt: Standing }) {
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
