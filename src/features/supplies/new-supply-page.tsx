import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { SupplyForm } from './supply-form'

export function NewSupplyPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.supply.add}
      formName="supply"
      page={{ to: '/supplies/new' }}
      listPage={{ to: '/supplies' }}
      listTitle={messages.supply.title}
    >
      {(draftId) => (
        <SupplyForm
          supplyId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/supplies', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
