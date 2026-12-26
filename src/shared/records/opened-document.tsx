import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { HistoryTables } from '@/shared/history/describe-history'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'

type OpenedDocumentProps<Row> = {
  table: string
  group: string
  tables: HistoryTables
  recordId: string
  load: () => Promise<Row | null>
  back: ReactNode
  about: (row: Row) => ReactNode
  children: (row: Row) => ReactNode
}

export function OpenedDocument<Row extends { document_number: string }>({
  table,
  group,
  tables,
  recordId,
  load,
  back,
  about,
  children,
}: OpenedDocumentProps<Row>) {
  const { data, isError, error, refetch } = useQuery({
    queryKey: [group, table, recordId],
    queryFn: load,
  })
  if (data === undefined) {
    return isError ? (
      <RetryPage error={error} onRetry={() => refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (data === null)
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={data.document_number} isRecord back={back}>
        {about(data)}
      </ScreenHeader>
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: (
              <div className="flex max-w-xl flex-col items-stretch gap-6">
                {children(data)}
              </div>
            ),
          },
          {
            id: 'history',
            label: messages.history.title,
            content: <RecordHistory table={table} recordId={recordId} tables={tables} />,
          },
        ]}
      />
    </section>
  )
}
