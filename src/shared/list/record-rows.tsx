import type { ReactNode } from 'react'
import { cardClasses, cardListClasses } from '@/shared/records/record-row'
import { RetryMessage } from '@/shared/retry-message'
import { EmptyList } from './empty-list'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { useRows } from './use-rows'

type RecordRowsProps<Row extends { id: string }> = {
  label: string
  empty: string
  queryKey: string[]
  loadPage: (afterId: string | undefined) => Promise<Row[]>
  children: (row: Row) => ReactNode
}

export function RecordRows<Row extends { id: string }>(props: RecordRowsProps<Row>) {
  const { label, empty, queryKey, loadPage, children } = props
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
      <ul aria-label={label} className={cardListClasses}>
        {list.rows.map((row) => (
          <li key={row.id} className={cardClasses}>
            {children(row)}
          </li>
        ))}
      </ul>
      <MoreRows {...list} />
    </>
  )
}
