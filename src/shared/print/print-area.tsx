import type { ReactNode, Ref } from 'react'
import { messages } from '@/shared/messages'
import type { Paper } from './paper'
import type { Shift } from './print-shifts'

type PrintAreaProps = {
  area: Ref<HTMLElement>
  paper: Paper
  shift: Shift
  children: ReactNode
}

export function PrintArea({ area, paper, shift, children }: PrintAreaProps) {
  const isShifted = shift.top !== 0 || shift.left !== 0
  return (
    <>
      <style>
        {`@page { size: ${paper.width}mm ${paper.height}mm; margin: 0; }`}
        {isShifted
          ? `@media print { [data-print-sheet] > * { translate: ${shift.left}mm ${shift.top}mm; } }`
          : ''}
      </style>
      <section
        ref={area}
        aria-label={messages.printing.sheets}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys scroll wide paper only when it has focus
        tabIndex={0}
        className="flex max-w-full flex-wrap gap-6 overflow-x-auto pb-10 print:block print:overflow-visible print:outline-none print:pb-0"
      >
        {children}
      </section>
    </>
  )
}
