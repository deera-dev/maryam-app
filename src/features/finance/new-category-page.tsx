import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { CategoryForm } from './category-form'

const texts = messages.cashCategory

export function NewCategoryPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (
    <NewRecordPage
      title={texts.add}
      formName="cash_category"
      page={{ to: '/finance/categories/new' }}
      listPage={{ to: '/finance/categories' }}
      listTitle={texts.title}
      roles="money"
    >
      {(draftId) => (
        <CategoryForm
          category={null}
          draftId={draftId}
          onSaved={async () => {
            await refreshRecords(queryClient)
            await navigate({ to: '/finance/categories', replace: true })
          }}
        />
      )}
    </NewRecordPage>
  )
}
