import { X } from 'lucide-react'
import { type ClipboardEvent, memo } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import type { CellPlace } from './cell-frame'
import { ChoiceCell } from './choice-cell'
import type { Choice } from './directory'
import { type EntryColumn, isNumberColumn } from './entry-column'
import type { EntryRow, RowProblem } from './entry-rows'
import { NumberCell } from './number-cell'
import { TextCell } from './text-cell'

const texts = messages.entryTable

export type CellProps<Column> = {
  column: Column
  row: EntryRow
  name: string
  problem: string | undefined
  position: CellPlace
  isNew: boolean
  onType: (text: string) => void
  onPaste: (event: ClipboardEvent<HTMLInputElement>) => void
  onLeave: () => void
}

export type LineActions = {
  change: (place: number, column: string, text: string) => void
  choose: (place: number, column: string, choice: Choice) => void
  paste: (place: number, column: string, text: string) => boolean
  leave: (place: number, column: string) => void
  remove: (place: number) => void
}

type EntryLineProps = {
  place: number
  row: EntryRow
  columns: EntryColumn[]
  problems: Record<string, RowProblem> | undefined
  showsMissing: boolean
  isNew: boolean
  repeated: string
  actions: LineActions
}

function EveryLine(props: EntryLineProps) {
  const {
    place,
    row,
    columns,
    problems = {},
    showsMissing,
    isNew,
    repeated,
    actions,
  } = props
  const numbers = columns.filter(isNumberColumn)
  const isCrowded =
    numbers.length > 2 && !numbers.some(({ isLong, isHalf }) => isLong || isHalf)
  const number = String(place + 1)
  const first = columns.find(({ id }) => id !== repeated)?.id

  return (
    <tr
      className={cn(
        'group relative grid grid-cols-2 gap-2 border-b px-4 py-4 last:border-b-0 sm:pr-17 xl:table-row',
        isCrowded ? 'min-[22rem]:grid-cols-3 sm:grid-cols-6' : 'sm:grid-cols-4',
      )}
    >
      {columns.map((column) => {
        const { id, label } = column
        const problem = problems[id]
        const cell = {
          row,
          isNew,
          position: {
            isFirst: id === first,
            isTucked: id === repeated || (isNew && id !== first),
          },
          name: texts.cell.replace('{column}', label).replace('{place}', number),
          problem: !problem?.isMissing || showsMissing ? problem?.text : undefined,
          onType: (text: string) => actions.change(place, id, text),
          onLeave: () => actions.leave(place, id),
          onPaste: (event: ClipboardEvent<HTMLInputElement>) => {
            const isHandled = actions.paste(
              place,
              id,
              event.clipboardData.getData('text/plain'),
            )
            if (isHandled) event.preventDefault()
          },
        }
        if (column.kind === 'choice') {
          return (
            <ChoiceCell
              key={id}
              {...cell}
              column={column}
              onChoose={(choice) => actions.choose(place, id, choice)}
            />
          )
        }
        return isNumberColumn(column) ? (
          <NumberCell key={id} {...cell} column={column} />
        ) : (
          <TextCell key={id} {...cell} column={column} />
        )
      })}
      <td className="absolute top-5 right-3 xl:static xl:w-14 xl:border-b xl:p-1 xl:align-top xl:group-last:border-b-0">
        {isNew ? null : (
          <button
            type="button"
            aria-label={texts.remove.replace('{place}', number)}
            className="press flex size-12 items-center justify-center rounded-full outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50"
            onClick={() => actions.remove(place)}
          >
            <X aria-hidden className="size-5" />
          </button>
        )}
      </td>
    </tr>
  )
}

const written = ({ row, problems, repeated }: EntryLineProps) =>
  JSON.stringify([row, problems, repeated])

export const EntryLine = memo(
  EveryLine,
  (before, after) =>
    before.columns === after.columns &&
    before.actions === after.actions &&
    before.showsMissing === after.showsMissing &&
    before.isNew === after.isNew &&
    written(before) === written(after),
)
