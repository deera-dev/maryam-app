import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { listCashMovements } from './cash-requests'
import { MovementRow } from './movement-row'
import { movementTable } from './movement-table'
import { useBalances } from './use-balances'
import { useCashFilters } from './use-cash-filters'

const texts = messages.cash

export function AccountBookPage() {
  return (
    <RoleOnly title={texts.title} roles="money">
      <AccountBook />
    </RoleOnly>
  )
}

function AccountBook() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { cashAccountId = '' } = useParams({ strict: false })
  const balances = useBalances()
  const { dates, kinds, categories } = useCashFilters()
  const back = <BackLink to="/finance">{texts.title}</BackLink>

  if (balances.data === undefined) {
    return balances.isError ? (
      <RetryPage error={balances.error} onRetry={() => balances.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const account = balances.data.find((row) => row.cash_account_id === cashAccountId)
  if (!account) return <ScreenMessage title={messages.settings.notFound} back={back} />
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={account.name} isRecord back={back} />
      <div className="flex max-w-xl flex-col gap-4">
        <TotalPanel label={texts.balance} total={formatRupiah(account.closing)} />
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/finance/transfers/new" state={{ comesBack: true }}>
              {messages.cashTransfer.add}
            </Link>
          </Button>
          {account.has_opening_balance || account.archived_at ? null : (
            <Button asChild variant="outline">
              <Link to="/finance/opening" state={{ comesBack: true }}>
                {messages.openingBalance.add}
              </Link>
            </Button>
          )}
        </div>
      </div>
      <RecordRows
        label={texts.book}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[dates, kinds, categories]}
        empty={texts.emptyBook}
        queryKey={['cash', 'movements', brand.id, cashAccountId]}
        loadPage={({ chosen, ...page }) =>
          listCashMovements(client, brand.id, {
            ...page,
            chosen: { ...chosen, accounts: [cashAccountId] },
          })
        }
        table={movementTable}
      >
        {(movement) => <MovementRow movement={movement} />}
      </RecordRows>
    </section>
  )
}
