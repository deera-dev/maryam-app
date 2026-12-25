import type { ReactNode } from 'react'
import { RetryMessage } from '@/shared/retry-message'
import { EmptyList } from './empty-list'
import { ListRows } from './list-rows'
import type { ListTable } from './list-table'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { TableSwitch } from './table-switch'
import { useListView } from './use-list-view'
import { useRows } from './use-rows'

type RecordRowsProps<Row extends { id: string }> = {
  label: string
  empty: string
  queryKey: string[]
  loadPage: (afterId: string | undefined) => Promise<Row[]>
  table?: ListTable<Row>
  children: (row: Row) => ReactNode
}

export function RecordRows<Row extends { id: string }>(props: RecordRowsProps<Row>) {
  const { label, empty, queryKey, loadPage, table, children } = props
  const { isTable, changeView } = useListView()
  const list = useRows<Row>({ queryKey, loadPage })

  if (list.rows === undefined) {
    return list.isError ? (
      <RetryMessage error={list.error} onRetry={() => list.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (list.rows.length === 0) return <EmptyList>{empty}</EmptyList>
  return (
    <>
      {table ? (
        <div>
          <TableSwitch isTable={isTable} onChange={changeView} />
        </div>
      ) : null}
      <ListRows label={label} rows={list.rows} table={isTable ? table : null}>
        {children}
      </ListRows>
      <MoreRows {...list} />
    </>
  )
}
