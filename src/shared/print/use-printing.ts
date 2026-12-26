import { useMutation } from '@tanstack/react-query'
import { useRef } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import type { Paper } from './paper'
import type { Shift } from './print-shifts'
import { directPrinter } from './printer-choice'
import { sendPdf } from './qz'

const texts = messages.printing

export function usePrinting(paper: Paper, name: string, shift: Shift) {
  const client = useClient()
  const area = useRef<HTMLDivElement>(null)
  const printer = directPrinter(paper.use)
  const sending = useMutation({
    mutationFn: async (chosen: string) => {
      const sheets = area.current?.querySelectorAll<HTMLElement>('[data-print-sheet]')
      const { sheetsToPdf } = await import('./sheet-pdf')
      const pdf = await sheetsToPdf([...(sheets ?? [])], paper, shift)
      await sendPdf(client, chosen, { pdf, paper, name })
    },
    onSuccess: (_, chosen) => toast(texts.sent.replace('{printer}', chosen)),
    onError: () => {
      toast.error(texts.notSent)
      window.print()
    },
  })

  return {
    area,
    printer,
    isPending: sending.isPending,
    print: () => (printer ? sending.mutate(printer) : window.print()),
  }
}
