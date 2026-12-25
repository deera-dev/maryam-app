import { useNavigate } from '@tanstack/react-router'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { FabricForm } from './fabric-form'

export function NewFabricPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.fabric.add}
      formName="fabric"
      page={{ to: '/fabrics/new' }}
      listPage={{ to: '/fabrics' }}
      listTitle={messages.fabric.title}
      roles={fabricEditors}
    >
      {(draftId) => (
        <FabricForm
          fabricId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/fabrics', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
