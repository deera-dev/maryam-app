import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { AccountBalances } from './account-balances'
import { listCashMovements } from './cash-requests'
import { MovementRow } from './movement-row'
import { movementFile, movementTable } from './movement-table'
import { useCashFilters } from './use-cash-filters'

const texts = messages.cash

export function CashPage() {
  return (
    <RoleOnly title={texts.title} roles="money">
      <CashList />
    </RoleOnly>
  )
}

function CashList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { dates, accounts, kinds, categories } = useCashFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="cash"
      icon="wallet"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[dates, accounts, kinds, categories]}
      queryKey={['cash', 'movements', brand.id]}
      loadPage={(page) => listCashMovements(client, brand.id, page)}
      empty={texts.empty}
      top={<AccountBalances />}
      table={movementTable}
      file={movementFile}
      action={
        <Button asChild className="sm:self-start">
          <Link to="/finance/entries/new">
            <Plus aria-hidden className="size-5" />
            {messages.cashEntry.title}
          </Link>
        </Button>
      }
    >
      {(movement) => <MovementRow movement={movement} />}
    </ListScreen>
  )
}
