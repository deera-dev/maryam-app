import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { listDebts } from '@/shared/debts/debt-requests'
import { DebtRow } from '@/shared/debts/debt-row'
import { debtFile, debtStatusFilter, debtTable } from '@/shared/debts/debt-table'
import { formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { useDebtTotals, useOwedSuppliers } from './payment-requests'

const texts = messages.debt

export function DebtsPage() {
  return (
    <RoleOnly title={texts.title} roles="money">
      <DebtList />
    </RoleOnly>
  )
}

function DebtTotals() {
  const { data: totals } = useDebtTotals()
  if (!totals?.remaining) return null
  const soon = totals.due_soon - totals.late
  const facts = joinFacts([
    totals.late > 0 && texts.totalLate.replace('{amount}', formatRupiah(totals.late)),
    soon > 0 && texts.totalSoon.replace('{amount}', formatRupiah(soon)),
  ])
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <TotalPanel label={texts.total} total={formatRupiah(totals.remaining)} />
      {facts ? <p className="px-2 text-muted-foreground">{facts}</p> : null}
    </div>
  )
}

function DebtList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const suppliers = useOwedSuppliers()
  const supplierFilter = {
    id: 'suppliers' as const,
    label: messages.supplier.title,
    options: (suppliers.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
  }

  return (
    <ListScreen
      key={brand.id}
      screen="debts"
      icon="shop"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        debtStatusFilter,
        supplierFilter,
        { id: 'dates' as const, label: texts.dueDate, options: [], isDates: true },
      ]}
      queryKey={['suppliers', 'debts', brand.id]}
      loadPage={(page) => listDebts(client, brand.id, page)}
      empty={texts.empty}
      top={
        <div className="flex flex-col gap-3">
          <DebtTotals />
          <Button asChild variant="outline" className="self-start">
            <Link to="/finance/debts/opening">{messages.openingDebt.add}</Link>
          </Button>
        </div>
      }
      table={debtTable}
      file={debtFile}
      action={
        <Button asChild className="sm:self-start">
          <Link to="/finance/debts/pay">{texts.payTitle}</Link>
        </Button>
      }
    >
      {(debt) => <DebtRow debt={debt} />}
    </ListScreen>
  )
}
