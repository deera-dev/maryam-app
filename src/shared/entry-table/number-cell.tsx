import { useId } from 'react'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { CellDetail, CellFrame, cellInputClasses } from './cell-frame'
import type { NumberColumn } from './entry-column'
import type { CellProps } from './entry-line'
import { moveBetweenCells } from './move-between-cells'

const longestAmount = 13

function showMoney(text: string) {
  return /^\d+$/.test(text) ? formatNumber(Number(text)) : text
}

function readMoney(typed: string) {
  return typed.replace(/\D/g, '').replace(/^0+/, '').slice(0, longestAmount)
}

export function NumberCell(props: CellProps<NumberColumn>) {
  const { column, row, name, problem, onType, onPaste, onLeave } = props
  const id = useId()
  const text = row[column.id] ?? ''
  const isMoney = column.kind === 'money'
  const unit = column.unit?.(row)
  const detail = column.detail?.(row)
  const notes = [unit && `${id}-unit`, detail && `${id}-detail`, problem && id]
    .filter(Boolean)
    .join(' ')

  return (
    <CellFrame
      {...props.position}
      label={column.label}
      isWide={column.isLong ?? false}
      width={column.needsRoom ? 'xl:min-w-28' : undefined}
      problem={problem}
      noteId={id}
    >
      <div className="flex items-center gap-2">
        <input
          className={cn(cellInputClasses, 'xl:text-right')}
          aria-label={name}
          aria-invalid={problem !== undefined}
          aria-describedby={notes || undefined}
          data-column={column.id}
          disabled={text === '' && column.isClosed?.(row)}
          inputMode={column.kind === 'quantity' ? 'decimal' : 'numeric'}
          autoComplete="off"
          placeholder={column.hint?.(row) ?? ''}
          value={isMoney ? showMoney(text) : text}
          onChange={({ target }) =>
            onType(isMoney ? readMoney(target.value) : target.value)
          }
          onPaste={onPaste}
          onBlur={onLeave}
          onKeyDown={moveBetweenCells}
        />
        {unit ? (
          <span
            id={`${id}-unit`}
            className="shrink-0 pb-1 text-muted-foreground xl:pr-3 xl:pb-0"
          >
            {unit}
          </span>
        ) : null}
      </div>
      <CellDetail id={`${id}-detail`} text={detail} />
    </CellFrame>
  )
}
