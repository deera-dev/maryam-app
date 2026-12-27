import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { supplierRoles } from '@/shared/purchases/supplier-roles'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { SupplierForm } from './supplier-form'

export function NewSupplierPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.supplier.add}
      formName="supplier"
      page={{ to: '/suppliers/new' }}
      listPage={{ to: '/suppliers' }}
      listTitle={messages.supplier.title}
      roles={supplierRoles}
    >
      {(draftId) => (
        <SupplierForm
          supplierId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/suppliers', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
