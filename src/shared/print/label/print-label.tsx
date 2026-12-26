import { useMutation } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { hasBluetooth, isDismissed } from '../bluetooth'
import { directPrinter } from '../printer-choice'
import { sendCommands } from '../qz'
import { drawLabel, type LabelText } from './draw-label'
import { labelJob, readCopies } from './label-job'
import { labelPrinter } from './label-printer'

const texts = messages.label

export function PrintLabel({ code, sizes }: LabelText) {
  return (
    <Sheet
      name="print-label"
      title={texts.title}
      trigger={<Button variant="outline">{texts.open}</Button>}
    >
      {(close) => <LabelForm code={code} sizes={sizes} onSent={close} />}
    </Sheet>
  )
}

function LabelForm({ code, sizes, onSent }: LabelText & { onSent: () => void }) {
  const client = useClient()
  const [typed, setTyped] = useState('1')
  const label = useMemo(() => drawLabel({ code, sizes }), [code, sizes])
  const copies = readCopies(typed)
  const printer = directPrinter('label')
  const canSend = printer !== undefined || hasBluetooth()
  const sending = useMutation({
    mutationFn: async (amount: number) => {
      const commands = labelJob(label.dots, amount)
      if (!printer) return labelPrinter.send(commands)
      await sendCommands(client, printer, { commands, name: code }).catch(() => {
        throw Object.assign(new Error('QZ Tray is away'), { code: 'qz_away' })
      })
    },
    onSuccess: (_, amount) => {
      onSent()
      toast(texts.sent.replace('{amount}', formatNumber(amount)))
    },
  })

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (copies !== null) sending.mutate(copies)
      }}
    >
      <img
        src={label.picture}
        alt={texts.preview.replace('{code}', code)}
        className="w-60 self-center rounded-lg border"
      />
      <FormField
        label={texts.copies}
        inputMode="numeric"
        value={typed}
        error={copies === null ? texts.checkCopies : undefined}
        onChange={(event) => setTyped(event.target.value)}
      />
      <p className="text-muted-foreground">
        {printer
          ? messages.printing.goesTo.replace('{printer}', printer)
          : canSend
            ? texts.overBluetooth
            : texts.cannotSend}
      </p>
      <FormError error={isDismissed(sending.error) ? null : sending.error} />
      <Button
        type="submit"
        disabled={copies === null || !canSend}
        pending={sending.isPending}
      >
        {texts.print.replace('{amount}', formatNumber(copies ?? 0))}
      </Button>
    </form>
  )
}
