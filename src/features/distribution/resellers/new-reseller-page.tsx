import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { orderKeepers } from '../orders/order-roles'
import { ResellerForm } from './reseller-form'

export function NewResellerPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.reseller.add}
      formName="reseller"
      page={{ to: '/resellers/new' }}
      listPage={{ to: '/resellers' }}
      listTitle={messages.reseller.title}
      roles={orderKeepers}
    >
      {(draftId) => (
        <ResellerForm
          resellerId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/resellers', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
