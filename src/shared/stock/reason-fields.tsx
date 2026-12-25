import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { readReasons, type TypedReasons } from './typed-reasons'

const texts = messages.stockDifference
const choices = [{ value: '', label: messages.form.choose }, ...toOptions(texts.reasons)]

export type Difference = { id: string; name: string; amounts: string }

type ReasonFieldsProps = {
  differences: Difference[]
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function ReasonFields({ differences, value, error, onChange }: ReasonFieldsProps) {
  const typed = readReasons(value)
  const write = (next: TypedReasons) => onChange(JSON.stringify(next))
  const fill = (reason: string) =>
    write(Object.fromEntries(Object.keys(typed).map((id) => [id, { reason, note: '' }])))

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {differences.length > 1 ? (
        <SelectField
          label={texts.forAll}
          choices={choices}
          value=""
          onChange={({ target }) => target.value && fill(target.value)}
        />
      ) : null}
      {differences.map(({ id, name, amounts }) => {
        const { reason, note } = typed[id] ?? { reason: '', note: '' }
        return (
          <fieldset key={id} className="flex min-w-0 flex-col gap-3 border-t pt-4">
            <legend className="sr-only">{name}</legend>
            <p aria-hidden className="break-words font-bold">
              {name}
            </p>
            <p className="text-muted-foreground">{amounts}</p>
            <SelectField
              label={messages.void.reason}
              choices={choices}
              value={reason}
              onChange={({ target }) =>
                write({ ...typed, [id]: { reason: target.value, note } })
              }
            />
            {reason === 'other' ? (
              <FormField
                label={texts.note}
                autoComplete="off"
                maxLength={200}
                value={note}
                onChange={({ target }) =>
                  write({ ...typed, [id]: { reason, note: target.value } })
                }
              />
            ) : null}
          </fieldset>
        )
      })}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
