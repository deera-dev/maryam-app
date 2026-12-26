import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatNumber, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import type { Reason } from '@/shared/reject-reasons/reason-queries'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { signal } from '../scan-signal'
import { FaultField } from './fault-field'
import { countPieces, type Fault, isFilled, newFault, toLines } from './inspected-pieces'
import { type CardColor, recordInspection } from './inspection-requests'

const texts = messages.inspection

type InspectionFormProps = {
  cardId: string
  handedInOn: string
  colors: CardColor[]
  reasons: Reason[]
  onFinished?: (() => void) | undefined
}

export function InspectionForm(props: InspectionFormProps) {
  const { cardId, handedInOn, reasons, onFinished } = props
  const colors = props.colors.filter(({ remaining }) => remaining > 0)
  const client = useClient()
  const queryClient = useQueryClient()
  const [checked, setChecked] = useState<Record<string, string>>({})
  const [faults, setFaults] = useState<Fault[]>([])
  const [day, setDay] = useState(today())
  const [note, setNote] = useState('')
  const [error, setError] = useState<string>()
  const counted = countPieces(colors, checked, faults)
  const passed = counted.reduce((sum, color) => sum + color.passed, 0)
  const saving = useMutation({
    mutationFn: () =>
      recordInspection(client, cardId, {
        inspected_on: day,
        note,
        items: toLines(counted, faults),
      }),
    onSuccess: () => {
      signal('saved')
      toast(texts.saved)
      if (counted.every(({ isWhole }) => isWhole)) onFinished?.()
    },
    onError: () => signal('blocked'),
    onSettled: () => refreshRecords(queryClient),
  })

  function check() {
    if (!faults.every(isFilled)) return texts.checkFaults
    if (!counted.every(({ isValid }) => isValid)) return texts.checkPieces
    if (toLines(counted, faults).length === 0) return texts.checkPieces
    if (day < handedInOn || day > today()) return texts.checkDay
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        const problem = check()
        setError(problem)
        if (!problem) saving.mutate()
      }}
    >
      {colors.map(({ id, name, remaining }) => (
        <FormField
          key={id}
          label={colors.length > 1 ? `${texts.looked} ${name}` : texts.looked}
          hint={texts.waiting.replace('{amount}', formatNumber(remaining))}
          inputMode="numeric"
          autoComplete="off"
          value={checked[id] ?? String(remaining)}
          onChange={({ target }) => setChecked({ ...checked, [id]: target.value })}
        />
      ))}
      {faults.map((fault, index) => (
        <FaultField
          key={fault.id}
          fault={fault}
          place={index + 1}
          colors={colors}
          reasons={reasons}
          onChange={(next) =>
            setFaults(faults.map((other) => (other === fault ? next : other)))
          }
          onRemove={() => setFaults(faults.filter((other) => other !== fault))}
        />
      ))}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => setFaults([...faults, newFault(colors[0]?.id ?? '')])}
      >
        {texts.addFault}
      </Button>
      <p role="status" className="title text-2xl">
        {texts.passed.replace('{amount}', formatNumber(passed || 0))}
      </p>
      <FormField
        label={texts.day}
        type="date"
        min={handedInOn}
        max={today()}
        value={day}
        onChange={({ target }) => setDay(target.value)}
      />
      <FormField
        label={messages.purchase.note}
        autoComplete="off"
        maxLength={500}
        value={note}
        onChange={({ target }) => setNote(target.value)}
      />
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <FormError error={saving.error} />
      <Button type="submit" pending={saving.isPending}>
        {texts.save}
      </Button>
    </form>
  )
}
