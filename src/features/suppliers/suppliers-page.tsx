import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { seesMoney, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { supplierRoles } from '@/shared/purchases/supplier-roles'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { statusFilter } from '@/shared/records/status-filter'
import { Button } from '@/shared/ui/button'
import { listSuppliers } from './supplier-requests'
import { supplierTable } from './supplier-table'

const texts = messages.supplier

const debtFilter = {
  id: 'debt' as const,
  label: texts.debt,
  options: [{ value: 'yes', label: texts.withDebt }],
}

export function SuppliersPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const money = seesMoney(brand)

  return (
    <RoleOnly title={texts.title} roles={supplierRoles}>
      <ListScreen
        key={brand.id}
        screen="suppliers"
        icon="shop"
        title={texts.title}
        searchLabel={texts.search}
        sorts={money ? texts.sorts : { name: texts.sorts.name }}
        filters={money ? [statusFilter, debtFilter] : [statusFilter]}
        queryKey={['suppliers', brand.id]}
        loadPage={(page) => listSuppliers(client, brand.id, page)}
        empty={texts.empty}
        table={supplierTable}
        action={
          <Button asChild className="sm:self-start">
            <Link to="/suppliers/new">
              <Plus aria-hidden className="size-5" />
              {texts.add}
            </Link>
          </Button>
        }
      >
        {(row) => (
          <Link
            to="/suppliers/$supplierId"
            params={{ supplierId: row.id }}
            className={rowClasses}
          >
            <RecordRow
              name={row.name}
              detail={[
                row.phone,
                row.debt ? texts.owed.replace('{amount}', formatRupiah(row.debt)) : null,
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
