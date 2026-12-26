import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { CategoryForm } from './category-form'
import { archiveCategory, getCategory } from './category-requests'
import { financeHistoryTables } from './finance-history'

const texts = messages.cashCategory

export function CategoryPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { categoryId = '' } = useParams({ strict: false })
  const load = () => getCategory(client, categoryId)
  const category = useQuery({
    queryKey: ['cash_categories', 'detail', categoryId],
    queryFn: load,
  })

  return (
    <RecordPage
      key={categoryId}
      table="cash_categories"
      recordId={categoryId}
      title={texts.title}
      listPage={{ to: '/finance/categories' }}
      roles="money"
      historyTables={financeHistoryTables}
      duplicateText={texts.duplicate}
      load={load}
      archive={(archived) => archiveCategory(client, categoryId, archived)}
      canArchive={category.data?.source_key === null}
    >
      {category.data ? (
        <CategoryForm
          category={category.data}
          onSaved={() => refreshRecords(queryClient)}
        />
      ) : null}
    </RecordPage>
  )
}
