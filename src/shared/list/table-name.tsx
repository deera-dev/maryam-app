import { Link } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import {
  hasOwnColumn,
  isNumberColumn,
  joinFacts,
  type ListTable,
  type TableColumn,
} from './list-table'

type TableNameProps<Row, Sort extends string> = {
  table: ListTable<Row, Sort>
  columns: TableColumn<Row, Sort>[]
  row: Row
  isWide: boolean
}

export function TableName<Row, Sort extends string>({
  table,
  columns,
  row,
  isWide,
}: TableNameProps<Row, Sort>) {
  const page = table.page?.(row)
  const detail = table.detail?.(row)
  const badge = table.badge?.(row)
  const facts = columns.flatMap((column) => {
    if (isNumberColumn(column) || hasOwnColumn(column)) return []
    const text = column.text(row)
    if (!text) return []
    const { id, hasOwnLine = false } = column
    return [{ id, hasOwnLine, text: column.isNamed ? `${column.label} ${text}` : text }]
  })
  const short = joinFacts([
    detail,
    ...facts.filter(({ hasOwnLine }) => !hasOwnLine).map(({ text }) => text),
  ])

  const content = (
    <div className="flex flex-col items-start gap-1 @4xl:flex-row @4xl:flex-wrap @4xl:items-center @4xl:gap-x-2">
      <span className="flex w-full items-start justify-between gap-3 @4xl:contents">
        {page ? (
          <Link
            {...page}
            className="min-w-0 break-words font-bold text-lg leading-tight tracking-tight outline-none @4xl:w-full after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-primary/50 focus-visible:after:ring-inset"
          >
            {table.name(row)}
          </Link>
        ) : (
          <span className="min-w-0 break-words font-bold text-lg leading-tight tracking-tight @4xl:w-full">
            {table.name(row)}
          </span>
        )}
        {badge ? <span className="shrink-0">{badge}</span> : null}
      </span>
      {short ? (
        <span className="break-words text-muted-foreground @4xl:hidden">{short}</span>
      ) : null}
      {detail ? (
        <span className="hidden break-words text-muted-foreground @4xl:block">
          {detail}
        </span>
      ) : null}
      {facts
        .filter(({ hasOwnLine }) => hasOwnLine)
        .map(({ id, text }) => (
          <span key={id} className="break-words @4xl:hidden">
            {text}
          </span>
        ))}
      {table.action ? <div className="relative z-1">{table.action(row)}</div> : null}
    </div>
  )

  return (
    <th
      scope="row"
      className={cn(
        'min-w-0 text-left font-medium @4xl:border-b @4xl:py-3.5 @4xl:pr-3 @4xl:pl-5 @4xl:align-top @4xl:group-last:border-b-0',
        isWide && 'col-span-full',
      )}
    >
      {table.lead ? (
        <div className="flex items-center @4xl:-my-2.5">
          <div className="relative z-1 -ml-3 shrink-0">{table.lead(row)}</div>
          <div className="min-w-0 flex-1">{content}</div>
        </div>
      ) : (
        content
      )}
    </th>
  )
}
