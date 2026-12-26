import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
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
    <td
      className={cn(
        cellClasses,
        'min-w-0 break-words',
        column.hasOwnColumn ? 'block' : 'hidden',
      )}
    >
      {column.text(row)}
    </td>
  )
}

function describeAmount(amount: number, until: number, isSigned = false) {
  if (until > amount) {
    return messages.list.between
      .replace('{from}', formatNumber(amount))
      .replace('{until}', formatNumber(until))
  }
  return `${isSigned && amount > 0 ? '+' : ''}${formatNumber(amount)}`
}

function NumberCell<Row, Sort extends string>({
  column,
  row,
}: CellProps<Row, NumberColumn<Row, Sort>>) {
  const amount = column.amount(row)
  const isEmpty = typeof amount !== 'number'
  const until = column.until?.(row) ?? amount
  return (
    <td
      className={cn(
        cellClasses,
        'block min-w-0 text-right font-bold',
        (isEmpty || amount === 0) && 'font-medium text-muted-foreground',
      )}
    >
      {isEmpty
        ? (column.missing?.(row) ?? '-')
        : describeAmount(amount, until ?? amount, column.isSigned)}
      {isEmpty || !column.unit ? null : (
        <span className="font-medium text-muted-foreground">{` ${column.unit(row)}`}</span>
      )}
    </td>
  )
}
