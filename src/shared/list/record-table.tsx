import { cn } from '@/shared/cn'
import { filledColumns, hasOwnColumn, isNumberColumn, type ListTable } from './list-table'
import { TableCell } from './table-cell'
import { TableHeading } from './table-heading'
import { TableName } from './table-name'

const lineClasses =
  'group relative grid gap-x-3 gap-y-2 border-b px-4 py-3.5 last:border-b-0 @4xl:table-row'

const gridClasses = [
  '',
  'grid-cols-[minmax(0,1fr)_auto]',
  'grid-cols-2',
  'grid-cols-2 @min-[18.5rem]:grid-cols-3',
  'grid-cols-2 @xl:grid-cols-4',
  'grid-cols-2 @min-[18.5rem]:grid-cols-3 @xl:grid-cols-5',
  'grid-cols-2 @min-[18.5rem]:grid-cols-3 @2xl:grid-cols-6',
]

type RecordTableProps<Row, Sort extends string> = {
  label: string
  rows: Row[]
  isBusy?: boolean
  table: ListTable<Row, Sort>
  sort?: Sort | undefined
  onSort?: ((sort: Sort) => void) | undefined
}

export function RecordTable<Row extends { id: string }, Sort extends string>(
  props: RecordTableProps<Row, Sort>,
) {
  const { label, rows, isBusy = false, table, sort, onSort } = props
  const columns = filledColumns(table.columns, rows)
  const aligned = columns.filter(hasOwnColumn)
  const line = cn(lineClasses, gridClasses[aligned.length] ?? gridClasses.at(-1))
  const isSideBySide = aligned.length === 1
  const sorting = { chosen: sort, onSort }

  return (
    <div className="panel @container overflow-clip">
      <table
        aria-label={label}
        aria-busy={isBusy}
        className="block w-full @4xl:table @4xl:border-separate @4xl:border-spacing-0"
      >
        <thead className="sticky top-0 z-10 block rounded-t-card bg-card font-semibold text-muted-foreground @4xl:table-header-group">
          <tr
            className={cn(
              line,
              'last:border-b',
              isSideBySide && 'grid-cols-1',
              aligned.length === 0 && 'sr-only @4xl:not-sr-only',
            )}
          >
            <TableHeading {...sorting} label={table.label} sort={table.sort} isName />
            {columns.map((column) => (
              <TableHeading
                key={column.id}
                {...sorting}
                label={
                  (isNumberColumn(column) && column.labelFor?.(rows)) || column.label
                }
                sort={column.sort}
                isNumber={isNumberColumn(column)}
                isShown={hasOwnColumn(column)}
              />
            ))}
          </tr>
        </thead>
        <tbody className="block @4xl:table-row-group">
          {rows.map((row) => (
            <tr key={row.id} className={cn(line, 'has-[a:hover]:bg-wash')}>
              <TableName
                table={table}
                columns={columns}
                row={row}
                isWide={!isSideBySide}
              />
              {columns.map((column) => (
                <TableCell key={column.id} column={column} row={row} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
