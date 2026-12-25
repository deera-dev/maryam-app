import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { CutterForm } from './cutter-form'

export function NewCutterPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.cutter.add}
      formName="cutter"
      page={{ to: '/settings/cutters/new' }}
      listPage={{ to: '/settings/cutters' }}
      listTitle={messages.cutter.title}
    >
      {(draftId) => (
        <CutterForm
          cutterId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/cutters', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
