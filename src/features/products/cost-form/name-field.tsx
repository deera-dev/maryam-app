import { X } from 'lucide-react'
import { useId } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'

const texts = messages.costForm

type NameFieldProps = {
  title: string
  value: string
  names: string[]
  error: string | undefined
  onChange: (name: string) => void
  onRemove: (() => void) | undefined
}

export function NameField(props: NameFieldProps) {
  const { title, value, names, error, onChange, onRemove } = props
  const listId = useId()
  return (
    <div className="flex items-start gap-2">
      <div className="min-w-0 flex-1">
        <FormField
          label={texts.name}
          aria-label={`${texts.name}, ${title}`}
          list={names.length > 0 ? listId : undefined}
          autoComplete="off"
          maxLength={60}
          value={value}
          error={error}
          onChange={({ target }) => onChange(target.value)}
        />
        <datalist id={listId}>
          {names.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
      {onRemove ? <RemoveButton title={title} onRemove={onRemove} /> : null}
    </div>
  )
}

export function RemoveButton({
  title,
  onRemove,
}: {
  title: string
  onRemove: () => void
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="mt-3.5 w-12 px-0"
      aria-label={texts.removeRow.replace('{name}', title)}
      onClick={onRemove}
    >
      <X aria-hidden className="size-5" />
    </Button>
  )
}
