import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { correctCount, type SewingCard } from './card-requests'

const texts = messages.sewingCard
const wholeNumber = /^[1-9]\d{0,4}$/

export function CorrectCount({ card }: { card: SewingCard }) {
  return (
    <Sheet
      name="correct-count"
      title={texts.count}
      trigger={<Button variant="outline">{texts.count}</Button>}
    >
      {(close) => <CountForm card={card} onSaved={close} />}
    </Sheet>
  )
}

function CountForm({ card, onSaved }: { card: SewingCard; onSaved: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [typed, setTyped] = useState(
    Object.fromEntries(card.colors.map(({ id, quantity }) => [id, String(quantity)])),
  )
  const [reason, setReason] = useState<string>(texts.countReason)
  const [isChecked, setChecked] = useState(false)
  const isRight = (id: string) => wholeNumber.test(typed[id]?.trim() ?? '')
  const isComplete = card.colors.every(({ id }) => isRight(id)) && reason.trim() !== ''
  const correct = useMutation({
    mutationFn: () =>
      correctCount(client, card.id, {
        colors: card.colors.map(({ id }) => ({ id, quantity: Number(typed[id]) })),
        reason,
      }),
    onSuccess: () => {
      onSaved()
      toast(texts.counted)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (isComplete) correct.mutate()
      }}
    >
      <p>{texts.countBody}</p>
      {card.colors.map(({ id, name }) => (
        <FormField
          key={id}
          label={name}
          inputMode="numeric"
          autoComplete="off"
          error={isChecked && !isRight(id) ? texts.checkCount : undefined}
          value={typed[id] ?? ''}
          onChange={({ target }) => setTyped({ ...typed, [id]: target.value })}
        />
      ))}
      <FormField
        label={messages.void.reason}
        autoComplete="off"
        maxLength={500}
        error={isChecked && !reason.trim() ? messages.void.checkReason : undefined}
        value={reason}
        onChange={({ target }) => setReason(target.value)}
      />
      <FormError error={correct.error} />
      <Button type="submit" pending={correct.isPending}>
        {messages.form.save}
      </Button>
    </form>
  )
}
