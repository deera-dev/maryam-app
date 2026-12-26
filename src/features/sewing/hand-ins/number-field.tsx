import { type RefObject, useEffect, useState } from 'react'
import { focusOnLaptop } from '@/shared/laptop'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { readTypedNumber } from '../card-number'

const texts = messages.handIns

type NumberFieldProps = {
  field: RefObject<HTMLInputElement | null>
  onFind: (numberEnd: string) => void
}

export function NumberField({ field, onFind }: NumberFieldProps) {
  const [text, setText] = useState('')
  const [isChecked, setChecked] = useState(false)
  const typed = readTypedNumber(text)

  useEffect(() => focusOnLaptop(field.current), [field])

  function find() {
    field.current?.focus()
    setChecked(!typed)
    if (!typed) return
    setText('')
    onFind(typed)
  }

  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <FormField
          ref={field}
          label={messages.scan.number}
          hint={texts.numberHint}
          error={isChecked && !typed ? texts.checkNumber : undefined}
          autoComplete="off"
          inputMode="tel"
          enterKeyHint="done"
          value={text}
          onChange={({ target }) => setText(target.value)}
          onKeyDown={(event) => {
            const { key, ctrlKey, metaKey, nativeEvent } = event
            if (key !== 'Enter' || ctrlKey || metaKey || nativeEvent.isComposing) return
            event.preventDefault()
            find()
          }}
        />
      </div>
      <Button variant="outline" className="mt-2" onClick={find}>
        {texts.add}
      </Button>
    </div>
  )
}
