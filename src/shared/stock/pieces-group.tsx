import { X } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'

type PiecesSize = {
  id: string
  name: string
  hint?: string | undefined
  error?: string | undefined
}

type PiecesGroupProps = {
  name: string
  sizes: PiecesSize[]
  typed: Record<string, string>
  onChange: (typed: Record<string, string>) => void
  onRemove?: (() => void) | undefined
}

export function PiecesGroup(props: PiecesGroupProps) {
  const { name, sizes, typed, onChange, onRemove } = props
  return (
    <fieldset className="w-full min-w-0">
      <legend className="mb-2 font-bold">{name}</legend>
      <div className="grid grid-cols-2 items-start gap-3">
        {sizes.map((size) => (
          <FormField
            key={size.id}
            label={size.name}
            hint={size.hint}
            error={size.error}
            inputMode="numeric"
            autoComplete="off"
            value={typed[size.id] ?? ''}
            onFocus={({ target }) => target.select()}
            onChange={({ target }) => onChange({ ...typed, [size.id]: target.value })}
          />
        ))}
      </div>
      {onRemove ? (
        <Button variant="outline" size="sm" className="mt-3" onClick={onRemove}>
          <X aria-hidden className="size-5" />
          {messages.cutting.removeFabric.replace('{name}', name)}
        </Button>
      ) : null}
    </fieldset>
  )
}
