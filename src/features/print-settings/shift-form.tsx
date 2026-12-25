import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import {
  cardPaper,
  receiptPaper,
  type ShiftedPaper,
  workOrderPaper,
} from '@/shared/print/paper'
import { PrintArea } from '@/shared/print/print-area'
import { savePrintShift, shiftOf, type usePrintShifts } from '@/shared/print/print-shifts'
import { usePrinting } from '@/shared/print/use-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { SwitchField } from '@/shared/ui/switch-field'
import { describeShift, move } from './shift-steps'
import { TestSheet } from './test-sheet'

const texts = messages.printing
const papers = {
  sewing_card: cardPaper,
  work_order_card: workOrderPaper,
  production_receipt: receiptPaper,
}
const uses = Object.keys(papers) as ShiftedPaper[]
const directions = [
  { label: texts.up, icon: ArrowUp, step: { top: -1, left: 0 } },
  { label: texts.down, icon: ArrowDown, step: { top: 1, left: 0 } },
  { label: texts.left, icon: ArrowLeft, step: { top: 0, left: -1 } },
  { label: texts.right, icon: ArrowRight, step: { top: 0, left: 1 } },
]

type ShiftFormProps = { shifts: ReturnType<typeof usePrintShifts>['data'] }

export function ShiftForm({ shifts }: ShiftFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const [use, setUse] = useState<ShiftedPaper>('sewing_card')
  const paper = papers[use]
  const saved = shiftOf(shifts, paper)
  const [changed, setChanged] = useState<typeof saved | null>(null)
  const shift = changed ?? saved
  const isSaved = shift.top === saved.top && shift.left === saved.left
  const { area, print, isPending } = usePrinting(paper, texts.test, shift)
  const saving = useMutation({
    mutationFn: () => savePrintShift(client, brand.id, use, shift),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['print_offsets'] })
      setChanged(null)
      toast(texts.shiftSaved)
    },
  })

  return (
    <>
      <section
        aria-label={texts.shift}
        className="flex max-w-xl flex-col gap-5 print:hidden"
      >
        <div className="flex flex-col gap-1">
          <h2 className="title text-2xl">{texts.shift}</h2>
          <p>{texts.shiftAbout}</p>
        </div>
        <SwitchField
          name="paper"
          label={texts.paper}
          choices={uses.map((value) => ({ value, label: texts.papers[value] }))}
          chosen={use}
          onChange={(event) => {
            setUse(event.target.value as ShiftedPaper)
            setChanged(null)
          }}
        />
        <Button
          variant="outline"
          className="self-start"
          pending={isPending}
          onClick={print}
        >
          {texts.printTest}
        </Button>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {directions.map(({ label, icon: Icon, step }) => (
            <Button
              key={label}
              variant="outline"
              size="sm"
              onClick={() => setChanged(move(shift, step))}
            >
              <Icon aria-hidden className="size-5" />
              {label}
            </Button>
          ))}
        </div>
        <p role="status" className="font-bold">
          {describeShift(shift)}
        </p>
        <FormError error={saving.error} />
        <Button
          className="self-start"
          disabled={isSaved}
          pending={saving.isPending}
          onClick={() => saving.mutate()}
        >
          {texts.saveShift}
        </Button>
      </section>
      <PrintArea area={area} paper={paper} shift={shift}>
        <TestSheet paper={paper} name={texts.papers[use]} />
      </PrintArea>
    </>
  )
}
