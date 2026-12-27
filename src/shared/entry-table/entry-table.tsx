import { type ReactNode, useRef } from 'react'
import { cn } from '@/shared/cn'
import { type EntryColumn, isNumberColumn } from './entry-column'
import { EntryLine } from './entry-line'
import { type EntryRow, type RowProblems, readRows } from './entry-rows'
import { focusFirstProblem } from './move-between-cells'
import { PasteSheet } from './paste-sheet'
import {
  addPastedRows,
  type EntryValue,
  type RowEvents,
  useLineActions,
} from './use-line-actions'

type EntryTableProps = RowEvents & {
  label: string
  columns: EntryColumn[]
  content: string
  value: EntryValue
  problems: RowProblems
  showsMissing: boolean
  error?: string | undefined
  note?: string | null
  tools?: ReactNode
  focusRef?: (target: { focus: () => void } | null) => void
}

function findRepeated(columns: EntryColumn[], row: EntryRow, above: EntryRow = {}) {
  const column = columns.find((entry) => entry.kind === 'choice' && entry.carriesDown)
  const text = column && row[column.id]
  return text && text === above[column.id] ? column.id : ''
}

export function EntryTable(props: EntryTableProps) {
  const { label, columns, content, value, problems, showsMissing, error, note } = props
  const actions = useLineActions(value, columns, props)
  const table = useRef<HTMLTableElement>(null)
  const rows = readRows(content)
  const lines = [...rows, {}].map((row, place) => ({ id: `line-${place}`, row, place }))

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <PasteSheet
          columns={columns}
          onPaste={(text) => addPastedRows(value, columns, text)}
        />
        {props.tools}
      </div>
      {error ? (
        <p
          role="alert"
          className="panel sticky top-[calc(0.75rem+env(safe-area-inset-top))] z-20 px-5 py-3 text-destructive"
        >
          {error}
        </p>
      ) : null}
      <div className="panel">
        <table
          ref={(element) => {
            table.current = element
            props.focusRef?.({ focus: () => focusFirstProblem(element) })
          }}
          aria-label={label}
          className="block w-full xl:table xl:border-separate xl:border-spacing-0"
        >
          <thead className="sr-only font-semibold text-muted-foreground xl:not-sr-only xl:table-header-group">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  className={cn(
                    'border-b px-4 py-3 text-left align-bottom leading-tight',
                    isNumberColumn(column) && 'text-right',
                  )}
                >
                  {column.label}
                </th>
              ))}
              <td className="border-b" />
            </tr>
          </thead>
          <tbody className="block xl:table-row-group">
            {lines.map(({ id, row, place }) => (
              <EntryLine
                key={id}
                place={place}
                row={row}
                columns={columns}
                problems={problems[place]}
                showsMissing={showsMissing}
                isNew={place === rows.length}
                repeated={findRepeated(columns, row, rows[place - 1])}
                actions={actions}
              />
            ))}
          </tbody>
        </table>
      </div>
      {note ? <p className="text-muted-foreground">{note}</p> : null}
    </div>
  )
}
