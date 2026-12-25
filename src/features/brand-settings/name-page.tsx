import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { nameLists, readNameList } from '@/shared/records/name-lists'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { NameForm } from './name-form'
import { archiveName, getName } from './name-requests'

export function NamePage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const params = useParams({ strict: false })
  const { nameId = '' } = params
  const list = readNameList(params.list)
  const { roles, texts } = nameLists[list]

  return (
    <RecordPage
      key={nameId}
      table={list}
      recordId={nameId}
      title={texts.title}
      listPage={{ to: '/settings/names/$list', params: { list } }}
      roles={roles}
      historyTables={{
        [list]: {
          added: texts.added,
          removed: texts.removed,
          columns: { name: { label: texts.name } },
        },
      }}
      duplicateText={texts.duplicate}
      load={() => getName(client, list, nameId)}
      archive={(archived) => archiveName(client, list, nameId, archived)}
    >
      <NameForm list={list} nameId={nameId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
