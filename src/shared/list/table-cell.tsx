import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { isNumberColumn, type NumberColumn, type TableColumn } from './list-table'

const cellClasses =
  '@4xl:table-cell @4xl:border-b @4xl:px-3 @4xl:py-3.5 @4xl:align-top @4xl:last:pr-5 @4xl:group-last:border-b-0'

type CellProps<Row, Column> = { column: Column; row: Row }

export function TableCell<Row, Sort extends string>({
  column,
  row,
}: CellProps<Row, TableColumn<Row, Sort>>) {
  if (isNumberColumn(column)) return <NumberCell column={column} row={row} />
  return (
    <td className={cn(cellClasses, 'hidden min-w-0 break-words')}>{column.text(row)}</td>
  )
}

function NumberCell<Row, Sort extends string>({
  column,
  row,
}: CellProps<Row, NumberColumn<Row, Sort>>) {
  const amount = column.amount(row)
  const isEmpty = typeof amount !== 'number'
  return (
    <td
      className={cn(
        cellClasses,
        'block min-w-0 text-right font-bold',
        (isEmpty || amount === 0) && 'font-medium text-muted-foreground',
      )}
    >
      {isEmpty
        ? '-'
        : `${column.isSigned && amount > 0 ? '+' : ''}${formatNumber(amount)}`}
      {isEmpty || !column.unit ? null : (
        <span className="font-medium text-muted-foreground">{` ${column.unit(row)}`}</span>
      )}
    </td>
  )
}
