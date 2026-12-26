import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { listDebts } from '@/shared/debts/debt-requests'
import { DebtRow } from '@/shared/debts/debt-row'
import { debtStatusFilter, debtTable } from '@/shared/debts/debt-table'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'

const texts = messages.debt

export function SupplierDebts({ supplierId }: { supplierId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return (
    <RecordRows
      label={texts.short}
      searchLabel={texts.searchNumber}
      sorts={texts.sorts}
      filters={[debtStatusFilter]}
      queryKey={['suppliers', 'debts', supplierId]}
      loadPage={({ chosen, ...page }) =>
        listDebts(client, brand.id, {
          ...page,
          chosen: { ...chosen, suppliers: [supplierId] },
        })
      }
      empty={messages.supplier.noDebt}
      table={debtTable}
    >
      {(debt) => <DebtRow debt={debt} />}
    </RecordRows>
  )
}
