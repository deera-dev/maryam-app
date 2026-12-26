import { useState } from 'react'
import { focusOnLaptop } from '@/shared/laptop'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { readTypedPlace } from './card-number'

const texts = messages.scan

export function NumberForm({ onOpen }: { onOpen: (place: string) => void }) {
  const [text, setText] = useState('')
  const [isChecked, setChecked] = useState(false)
  const place = readTypedPlace(text)

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (place) onOpen(place)
      }}
    >
      <FormField
        ref={focusOnLaptop}
        label={texts.number}
        hint={texts.numberHint}
        error={isChecked && !place ? texts.checkNumber : undefined}
        autoComplete="off"
        inputMode="tel"
        value={text}
        onChange={({ target }) => setText(target.value)}
      />
      <Button type="submit" variant="outline" className="self-start">
        {texts.open}
      </Button>
    </form>
  )
}
