import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { CustomerForm } from './customer-form'
import { customerKeepers } from './customer-roles'

const texts = messages.customer

export function NewCustomerPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={texts.add}
      formName="customer"
      page={{ to: '/customers/new' }}
      listPage={{ to: '/customers' }}
      listTitle={texts.title}
      roles={customerKeepers}
    >
      {(draftId) => (
        <CustomerForm
          customerId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/customers', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
