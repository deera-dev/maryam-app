import { useId } from 'react'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { CellFrame, cellInputClasses } from './cell-frame'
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

  return (
    <CellFrame
      {...props.position}
      label={column.label}
      isWide={false}
      problem={problem}
      noteId={id}
    >
      <input
        className={cn(cellInputClasses, 'xl:text-right')}
        aria-label={name}
        aria-invalid={problem !== undefined}
        aria-describedby={problem ? id : undefined}
        data-column={column.id}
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
    </CellFrame>
  )
}
