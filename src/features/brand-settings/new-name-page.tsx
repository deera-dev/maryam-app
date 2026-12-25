import { useQueryClient } from '@tanstack/react-query'
import { useParams, useRouter } from '@tanstack/react-router'
import { nameLists, readNameList } from '@/shared/records/name-lists'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { NameForm } from './name-form'

export function NewNamePage() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const list = readNameList(useParams({ strict: false }).list)
  const { formName, roles, texts } = nameLists[list]

  async function goBack() {
    await refreshRecords(queryClient)
    if (router.history.canGoBack()) return router.history.back()
    return router.navigate({ to: '/settings/names/$list', params: { list } })
  }

  return (
    <NewRecordPage
      key={list}
      title={texts.add}
      formName={formName}
      page={{ to: '/settings/names/$list/new', params: { list } }}
      listPage={{ to: '/settings/names/$list', params: { list } }}
      listTitle={texts.title}
      roles={roles}
    >
      {(draftId) => (
        <NameForm list={list} nameId={null} draftId={draftId} onSaved={goBack} />
      )}
    </NewRecordPage>
  )
}
