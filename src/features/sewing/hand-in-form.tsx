import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { handIn, type SewingCard } from './card-requests'
import { type KeptMaker, makerOf, noMaker } from './kept-maker'
import { describeMaker, MakerField } from './maker-field'
import { signal } from './scan-signal'

const texts = messages.scan
const incomplete = { value: 'incomplete', label: texts.incomplete }

type HandInFormProps = {
  card: SewingCard
  keptMaker: KeptMaker | null
  onSaved?: (maker: KeptMaker) => void
}

export function HandInForm({ card, keptMaker, onSaved }: HandInFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [maker, setMaker] = useState<KeptMaker>(
    () => makerOf(card) ?? keptMaker ?? noMaker,
  )
  const [day, setDay] = useState(today())
  const [isIncomplete, setIncomplete] = useState(false)
  const [note, setNote] = useState('')
  const [isChecked, setChecked] = useState(false)
  const checkMaker = maker.code ? undefined : messages.error.cardNeedsSewer
  const checkDay =
    day >= card.taken_on && day <= today() ? undefined : messages.error.checkHandInDay
  const saving = useMutation({
    mutationFn: () =>
      handIn(client, card.id, maker, {
        handed_in_on: day,
        is_incomplete: isIncomplete,
        incomplete_note: note,
      }),
    onSuccess: () => {
      signal('saved')
      toast(texts.saved, { description: describeMaker(maker.code, maker.name) })
      onSaved?.(maker)
    },
    onError: () => signal('blocked'),
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (!checkMaker && !checkDay) saving.mutate()
      }}
    >
      <MakerField
        chosen={maker.code ? describeMaker(maker.code, maker.name) : null}
        error={isChecked ? checkMaker : undefined}
        onPick={setMaker}
      />
      <FormField
        label={messages.sewingCard.handedInOn}
        type="date"
        min={card.taken_on}
        max={today()}
        error={isChecked ? checkDay : undefined}
        value={day}
        onChange={({ target }) => setDay(target.value)}
      />
      <ChoiceChips
        label={messages.sewingCard.statuses.incomplete}
        options={[incomplete]}
        chosen={isIncomplete ? [incomplete.value] : []}
        hint={texts.incompleteHint}
        onChange={(values) => setIncomplete(values.length > 0)}
      />
      {isIncomplete ? (
        <FormField
          label={messages.sewingCard.incompleteNote}
          autoComplete="off"
          maxLength={500}
          value={note}
          onChange={({ target }) => setNote(target.value)}
        />
      ) : null}
      <FormError error={saving.error} />
      <Button type="submit" pending={saving.isPending}>
        {texts.save}
      </Button>
    </form>
  )
}
