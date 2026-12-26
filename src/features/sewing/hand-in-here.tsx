import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { SewingCard } from './card-requests'
import { ChangeMaker } from './change-maker'
import { HandInForm } from './hand-in-form'

const texts = messages.scan

export function HandInHere({ card }: { card: SewingCard }) {
  const [isOpen, setOpen] = useState(false)
  if (!isOpen) {
    return (
      <div className="flex flex-col gap-3">
        <Button onClick={() => setOpen(true)}>{texts.title}</Button>
        <ChangeMaker card={card} />
      </div>
    )
  }

  return (
    <section aria-label={texts.title} className="panel flex w-full flex-col gap-5 p-4">
      <h2 className="title text-xl">{texts.title}</h2>
      <HandInForm card={card} keptMaker={null} onSaved={() => setOpen(false)} />
    </section>
  )
}
