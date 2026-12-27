import type { KeyboardEvent } from 'react'

const steps: Record<string, number> = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }

export function moveBetweenCells(event: KeyboardEvent<HTMLInputElement>) {
  const step = steps[event.key]
  if (!step || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  event.stopPropagation()
  const cell = event.currentTarget
  const inColumn = [...(cell.closest('table')?.querySelectorAll('input') ?? [])].filter(
    ({ dataset, disabled }) => dataset.column === cell.dataset.column && !disabled,
  )
  const next = inColumn[inColumn.indexOf(cell) + step]
  next?.focus()
  next?.select()
}

export function focusNextEmpty(line: HTMLTableRowElement | null | undefined) {
  const { activeElement: before } = document
  requestAnimationFrame(() => {
    const { activeElement: now } = document
    if (now !== before && now instanceof HTMLInputElement) return
    const cells = [...(line?.querySelectorAll('input') ?? [])]
    cells.find(({ value, disabled }) => !value && !disabled)?.focus()
  })
}

export function focusFirstProblem(table: HTMLElement | null) {
  requestAnimationFrame(() => {
    const wrong = table?.querySelector<HTMLInputElement>('input[aria-invalid=true]')
    wrong?.focus({ preventScroll: true })
    wrong?.closest('td')?.scrollIntoView?.({ block: 'center' })
  })
}
