import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { SizeForm } from './size-form'

export function NewSizePage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.size.add}
      formName="size"
      page={{ to: '/settings/sizes/new' }}
      listPage={{ to: '/settings/sizes' }}
      listTitle={messages.size.title}
    >
      {(draftId) => (
        <SizeForm
          sizeId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/sizes', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
