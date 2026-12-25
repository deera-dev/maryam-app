import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listCashAccounts } from './cash-account-requests'
import { cashAccountTable } from './cash-account-table'

const texts = messages.cashAccount

const kindFilter = {
  id: 'kinds' as const,
  label: texts.kind,
  options: toOptions(texts.kinds),
}

export function CashAccountsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.title}>
      <ListScreen
        key={brand.id}
        screen="cash-accounts"
        icon="wallet"
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={[kindFilter, statusFilter]}
        queryKey={['cash_accounts', brand.id]}
        loadPage={(page) => listCashAccounts(client, brand.id, page)}
        empty={texts.empty}
        table={cashAccountTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/settings/cash-accounts/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/settings/cash-accounts/$cashAccountId"
            params={{ cashAccountId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={[
                texts.kinds[row.kind],
                row.location_name,
                row.balance === null
                  ? null
                  : texts.balance.replace('{amount}', formatRupiah(row.balance)),
              ]
                .filter(Boolean)
                .join(' · ')}
              archived={row.archived_at !== null}
            />
          </Link>
        )}
      </ListScreen>
    </RoleOnly>
  )
}
