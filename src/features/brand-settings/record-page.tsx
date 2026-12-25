import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { RecordHistory } from '@/shared/history/record-history'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { ArchiveButton } from './archive-button'
import { BackLink, ManagerOnly } from './manager-only'
import { settingsHistoryTables } from './settings-history'

const texts = messages.settings

type RecordPageProps = {
  table: 'locations' | 'sizes'
  recordId: string
  title: string
  duplicateText: string
  load: () => Promise<{ name: string; archived_at: string | null } | null>
  archive: (archived: boolean) => Promise<unknown>
  children: ReactNode
}

export function RecordPage(props: RecordPageProps) {
  return (
    <ManagerOnly title={props.title}>
      <OpenRecord {...props} />
    </ManagerOnly>
  )
}

function OpenRecord({
  table,
  recordId,
  title,
  duplicateText,
  load,
  archive,
  children,
}: RecordPageProps) {
  const record = useQuery({ queryKey: [table, 'detail', recordId], queryFn: load })
  const back = <BackLink to={`/settings/${table}`}>{title}</BackLink>

  if (record.isError && record.data === undefined) {
    return <RetryMessage error={record.error} onRetry={() => record.refetch()} />
  }
  if (record.data === undefined) return <Loading />
  if (record.data === null) {
    return <ScreenMessage title={texts.notFound}>{back}</ScreenMessage>
  }

  const { name, archived_at } = record.data
  return (
    <section className="flex flex-col gap-5 py-4">
      {back}
      <div className="flex flex-col items-start gap-2">
        <h1 className="max-w-full break-words font-extrabold text-2xl">{name}</h1>
        {archived_at ? (
          <StatusBadge status="draft" label={texts.status.archived} />
        ) : null}
      </div>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: texts.content,
            content: (
              <div className="flex flex-col gap-6">
                {children}
                <ArchiveButton
                  archived={archived_at !== null}
                  duplicateText={duplicateText}
                  change={archive}
                />
              </div>
            ),
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table={table}
                recordId={recordId}
                tables={settingsHistoryTables}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
