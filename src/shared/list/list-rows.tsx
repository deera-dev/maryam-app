import type { ReactNode } from 'react'
import { cardClasses, cardListClasses } from '@/shared/records/record-row'
import type { ListTable } from './list-table'
import { RecordTable } from './record-table'

type ListRowsProps<Row, Sort extends string> = {
  label: string
  rows: Row[]
  isBusy?: boolean
  table?: ListTable<Row, Sort> | null | undefined
  sort?: Sort
  onSort?: (sort: Sort) => void
  children: (row: Row) => ReactNode
}

export function ListRows<Row extends { id: string }, Sort extends string>({
  label,
  rows,
  isBusy = false,
  table,
  sort,
  onSort,
  children,
}: ListRowsProps<Row, Sort>) {
  if (table) {
    return <RecordTable {...{ label, rows, isBusy, table, sort, onSort }} />
  }
  return (
    <ul aria-label={label} aria-busy={isBusy} className={cardListClasses}>
      {rows.map((row) => (
        <li key={row.id} className={cardClasses}>
          {children(row)}
        </li>
      ))}
    </ul>
  )
}
