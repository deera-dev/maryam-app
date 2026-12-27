import { useId } from 'react'
import { cn } from '@/shared/cn'
import { CellFrame, cellInputClasses } from './cell-frame'
import type { TextColumn } from './entry-column'
import type { CellProps } from './entry-line'
import { moveBetweenCells } from './move-between-cells'
import { isDay, tidyDate } from './typed-dates'

export function TextCell(props: CellProps<TextColumn>) {
  const { column, row, name, problem, onType, onPaste, onLeave } = props
  const id = useId()
  const text = row[column.id] ?? ''
  const isDate = column.kind === 'date'

  return (
    <CellFrame
      {...props.position}
      label={column.label}
      isWide={props.position.isFirst}
      width={column.isLong ? 'xl:min-w-42' : 'xl:min-w-26'}
      problem={problem}
      noteId={id}
    >
      <input
        className={cn(
          cellInputClasses,
          'max-sm:[&::-webkit-calendar-picker-indicator]:hidden',
        )}
        type={isDate && (text === '' || isDay(text)) ? 'date' : 'text'}
        aria-label={name}
        aria-invalid={problem !== undefined}
        aria-describedby={problem && id}
        data-column={column.id}
        autoComplete="off"
        maxLength={column.mostLetters}
        value={text}
        onChange={({ target }) => onType(target.value)}
        onPaste={onPaste}
        onBlur={() => {
          const day = isDate ? tidyDate(text) : text
          if (day !== text) onType(day)
          onLeave()
        }}
        onKeyDown={moveBetweenCells}
      />
    </CellFrame>
  )
}
