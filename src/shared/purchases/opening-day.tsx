import type { UseFormRegisterReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'

const texts = messages.openingMaterial

type OpeningDayProps = {
  day: UseFormRegisterReturn
  dayError: string | undefined
  note: UseFormRegisterReturn
  noteError: string | undefined
}

export function OpeningDay({ day, dayError, note, noteError }: OpeningDayProps) {
  return (
    <>
      <FormField label={texts.day} type="date" max={today()} error={dayError} {...day} />
      <TextAreaField label={messages.purchase.note} error={noteError} {...note} />
    </>
  )
}

export function unpricedNote(prices: (number | null)[]) {
  const amount = prices.filter((price) => price === null).length
  return amount > 0 ? texts.unpricedRows.replace('{amount}', String(amount)) : null
}

export function AlreadyOpened({ names }: { names: string[] }) {
  if (names.length === 0) return null
  return (
    <section aria-label={texts.opened} className="panel flex flex-col gap-2 px-5 py-5">
      <h2 className="title text-2xl">{texts.opened}</h2>
      <p className="max-w-xl text-muted-foreground">{texts.openedHint}</p>
      <p className="break-words font-bold">{names.join(', ')}</p>
    </section>
  )
}
