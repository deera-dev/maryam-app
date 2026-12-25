import type { KeyboardEvent } from 'react'

const steps: Record<string, number> = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }

export function moveBetweenCells(event: KeyboardEvent<HTMLInputElement>) {
  const step = steps[event.key]
  if (!step || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  event.stopPropagation()
  const cell = event.currentTarget
  const inColumn = [...(cell.closest('table')?.querySelectorAll('input') ?? [])].filter(
    ({ dataset }) => dataset.column === cell.dataset.column,
  )
  const next = inColumn[inColumn.indexOf(cell) + step]
  next?.focus()
  next?.select()
}

export function focusNextEmpty(line: HTMLTableRowElement | null | undefined) {
  requestAnimationFrame(() =>
    [...(line?.querySelectorAll('input') ?? [])].find(({ value }) => !value)?.focus(),
  )
}

export function focusFirstProblem(table: HTMLElement | null) {
  requestAnimationFrame(() =>
    table?.querySelector<HTMLInputElement>('input[aria-invalid=true]')?.focus(),
  )
}
