import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { sumOf, useBalances } from './use-balances'

const texts = messages.cash
const linkClasses =
  '-mx-4 flex min-h-15 items-center gap-3 px-4 py-2 outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset'

export function AccountBalances() {
  const balances = useBalances()
  if (balances.data === undefined) {
    return balances.isError ? (
      <RetryMessage error={balances.error} onRetry={() => balances.refetch()} />
    ) : (
      <div className="h-24 rounded-card bg-wash" />
    )
  }
  if (balances.data.length === 0) return <p>{texts.noAccounts}</p>
  const isUnopened = balances.data.some(
    ({ has_opening_balance, archived_at }) => !has_opening_balance && !archived_at,
  )
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <TotalPanel
        label={texts.total}
        total={formatRupiah(sumOf(balances.data, ({ closing }) => closing))}
      />
      <ul aria-label={texts.accounts} className="panel w-full px-4">
        {balances.data.map(({ cash_account_id: id, name, closing }) => (
          <li key={id} className="overflow-hidden border-b last:border-b-0">
            <Link
              to="/finance/accounts/$cashAccountId"
              params={{ cashAccountId: id }}
              className={linkClasses}
            >
              <span className="min-w-0 flex-1 break-words font-semibold">{name}</span>
              <span className="title text-xl">{formatRupiah(closing)}</span>
              <ChevronRight aria-hidden className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 lg:col-span-2">
        {isUnopened ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/finance/opening" state={{ comesBack: true }}>
              {messages.openingBalance.add}
            </Link>
          </Button>
        ) : null}
        {balances.data.length > 1 ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/finance/transfers/new" state={{ comesBack: true }}>
              {messages.cashTransfer.add}
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  )
}
