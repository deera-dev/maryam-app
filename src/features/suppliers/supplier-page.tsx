import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { seesMoney, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { supplierRoles } from '@/shared/purchases/supplier-roles'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { SupplierDebts } from './supplier-debts'
import { SupplierForm } from './supplier-form'
import { supplierHistoryTables } from './supplier-history'
import { archiveSupplier, getSupplier } from './supplier-requests'

const texts = messages.supplier

export function SupplierPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { supplierId = '' } = useParams({ strict: false })
  const debts = {
    id: 'debts',
    label: texts.debt,
    content: <SupplierDebts supplierId={supplierId} />,
  }

  return (
    <RecordPage
      key={supplierId}
      table="suppliers"
      recordId={supplierId}
      title={texts.title}
      listPage={{ to: '/suppliers' }}
      roles={supplierRoles}
      historyTables={supplierHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getSupplier(client, supplierId)}
      archive={(archived) => archiveSupplier(client, supplierId, archived)}
      extraTabs={seesMoney(brand) ? [debts] : []}
    >
      <SupplierForm supplierId={supplierId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
