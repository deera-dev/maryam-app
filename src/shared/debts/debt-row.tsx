import { Link } from '@tanstack/react-router'
import { formatRupiah } from '@/shared/format'
import type { Debt } from './debt-requests'
import { DebtBadge, debtPage, describeDebt, PayDebt } from './debt-table'

export function DebtRow({ debt }: { debt: Debt }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <Link
        {...debtPage(debt)}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
      >
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="break-words font-bold text-lg leading-tight tracking-tight">
            {debt.supplier_name}
          </span>
          <DebtBadge debt={debt} />
        </span>
        <span className="title text-2xl">
          {formatRupiah(debt.remaining || debt.amount)}
        </span>
        <span className="break-words text-muted-foreground">{describeDebt(debt)}</span>
      </Link>
      <PayDebt debt={debt} />
    </div>
  )
}
