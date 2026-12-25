import { useQuery } from '@tanstack/react-query'
import type { LinkProps } from '@tanstack/react-router'
import type { ComponentProps, ReactNode } from 'react'
import type { StaffRole } from '@/shared/current-staff'
import type { HistoryTables } from '@/shared/history/describe-history'
import { RecordHistory } from '@/shared/history/record-history'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { StatusBadge } from '@/shared/ui/status-badge'
import { Tabs } from '@/shared/ui/tabs'
import { ArchiveButton } from './archive-button'
import { BackLink, RoleOnly } from './role-only'

const texts = messages.settings

type RecordPageProps = {
  table: string
  recordId: string
  title: string
  listPage: LinkProps['to']
  roles?: StaffRole[]
  historyTables: HistoryTables
  duplicateText: string
  load: () => Promise<{ name: string; archived_at: string | null } | null>
  archive: (archived: boolean) => Promise<unknown>
  extraTabs?: ComponentProps<typeof Tabs>['tabs']
  children: ReactNode
}

export function RecordPage(props: RecordPageProps) {
  return (
    <RoleOnly title={props.title} roles={props.roles ?? []}>
      <OpenRecord {...props} />
    </RoleOnly>
  )
}

function OpenRecord(props: RecordPageProps) {
  const { table, recordId, title, listPage, extraTabs = [] } = props
  const record = useQuery({ queryKey: [table, 'detail', recordId], queryFn: props.load })
  const back = <BackLink to={listPage}>{title}</BackLink>

  if (record.isError && record.data === undefined) {
    return <RetryMessage error={record.error} onRetry={() => record.refetch()} />
  }
  if (record.data === undefined) return <Loading />
  if (record.data === null) {
    return <ScreenMessage title={texts.notFound}>{back}</ScreenMessage>
  }

  const { name, archived_at } = record.data
  const content = (
    <div className="flex flex-col gap-6">
      {props.children}
      <ArchiveButton
        archived={archived_at !== null}
        duplicateText={props.duplicateText}
        change={props.archive}
      />
    </div>
  )
  const history = (
    <RecordHistory table={table} recordId={recordId} tables={props.historyTables} />
  )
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
          { id: 'content', label: texts.content, content },
          ...extraTabs,
          { id: 'history', label: messages.history.title, content: history },
        ]}
      />
    </section>
  )
}
