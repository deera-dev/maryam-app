import type { ReactNode } from 'react'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import type { Paper } from './paper'
import { PrintArea } from './print-area'
import { shiftOf, usePrintShifts } from './print-shifts'
import { PrinterNote } from './printer-note'
import { usePrinting } from './use-printing'

type PrintPageProps = {
  title: string
  hint: string
  printLabel: string
  paper: Paper
  back: ReactNode
  controls?: ReactNode
  next?: ReactNode
  onPrint?: () => void
  children: ReactNode
}

export function PrintPage(props: PrintPageProps) {
  const { title, hint, printLabel, paper, back, controls, next, onPrint, children } =
    props
  const shifts = usePrintShifts()
  const shift = shiftOf(shifts.data, paper)
  const { area, print, printer, isPending } = usePrinting(paper, title, shift)
  return (
    <>
      <div className="print:hidden">
        <ScreenMessage title={title} body={printer ? undefined : hint} back={back}>
          {controls}
          <Button
            pending={isPending || shifts.isLoading}
            onClick={() => {
              onPrint?.()
              print()
            }}
          >
            {printLabel}
          </Button>
          {next}
          <PrinterNote printer={printer} />
        </ScreenMessage>
      </div>
      <PrintArea area={area} paper={paper} shift={shift}>
        {children}
      </PrintArea>
    </>
  )
}
