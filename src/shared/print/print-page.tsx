import type { ReactNode } from 'react'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import type { Paper } from './paper'

type PrintPageProps = {
  title: string
  hint: string
  printLabel: string
  paper: Paper
  back: ReactNode
  controls?: ReactNode
  onPrint?: () => void
  children: ReactNode
}

export function PrintPage(props: PrintPageProps) {
  const { title, hint, printLabel, paper, back, controls, onPrint, children } = props
  return (
    <>
      <style>{`@page { size: ${paper.width}mm ${paper.height}mm; margin: 0; }`}</style>
      <div className="print:hidden">
        <ScreenMessage title={title} body={hint} back={back}>
          {controls}
          <Button
            onClick={() => {
              onPrint?.()
              window.print()
            }}
          >
            {printLabel}
          </Button>
        </ScreenMessage>
      </div>
      <div className="flex max-w-full flex-wrap gap-6 overflow-x-auto pb-10 print:block print:overflow-visible print:pb-0">
        {children}
      </div>
    </>
  )
}
