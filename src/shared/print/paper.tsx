import type { ReactNode } from 'react'
import type { Database } from '@/lib/database.types'
import { cn } from '@/shared/cn'

export type ShiftedPaper = Database['public']['Enums']['printed_paper']
export type PrinterUse = ShiftedPaper | 'report' | 'label' | 'receipt'
export type Paper = {
  width: number
  height: number
  use?: PrinterUse
  isDotMatrix?: boolean
}

export const a4Portrait: Paper = { width: 210, height: 297, use: 'report' }
export const a4Landscape: Paper = { width: 297, height: 210, use: 'report' }
export const cardPaper: Paper = { width: 60, height: 100, use: 'sewing_card' }
export const workOrderPaper: Paper = { width: 120, height: 150, use: 'work_order_card' }
export const receiptPaper: Paper = {
  width: 240,
  height: 277,
  use: 'production_receipt',
  isDotMatrix: true,
}

type SheetPaperProps = {
  paper: Paper
  label: string
  className?: string
  children: ReactNode
}

export function PaperSheet({ paper, label, className, children }: SheetPaperProps) {
  return (
    <article
      data-print-sheet
      aria-label={label}
      style={{ width: `${paper.width}mm`, height: `${paper.height}mm` }}
      className={cn(
        'flex shrink-0 break-after-page flex-col overflow-hidden bg-paper text-shade [print-color-adjust:exact] last:break-after-auto',
        className,
      )}
    >
      {children}
    </article>
  )
}

export function splitPages<Row>(rows: Row[], perPage: number): Row[][] {
  const pages: Row[][] = []
  for (let start = 0; start < rows.length; start += perPage) {
    pages.push(rows.slice(start, start + perPage))
  }
  return pages
}
