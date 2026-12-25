import { Link } from '@tanstack/react-router'
import { Archive, Plus, X } from 'lucide-react'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { type ColorwayRow, newColorway, readColorways } from './fabric-rules'

const texts = messages.fabric

type ColorwaysFieldProps = {
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function ColorwaysField({ value, error, onChange }: ColorwaysFieldProps) {
  const colors = useChoices('colors')
  const rows = readColorways(value)
  const write = (next: ColorwayRow[]) => onChange(JSON.stringify(next))
  const change = (id: string, changes: Partial<ColorwayRow>) =>
    write(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)))

  return (
    <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-5">
      <legend className="float-left font-extrabold text-xl">{texts.colors}</legend>
      <p className="text-muted-foreground">{texts.colorNumberHint}</p>
      {rows.map((row, index) => (
        <ColorwayFields
          key={row.id}
          row={row}
          place={index + 1}
          choices={[
            { value: '', label: messages.form.choose },
            ...inUse(colors.data, row.color_id),
          ]}
          onChange={(changes) => change(row.id, changes)}
          onRemove={() => write(rows.filter(({ id }) => id !== row.id))}
        />
      ))}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        variant="outline"
        className="self-start"
        onClick={() => write([...rows, newColorway()])}
      >
        <Plus aria-hidden className="size-5" />
        {texts.addColor}
      </Button>
      <Button asChild variant="link" size="inline" className="self-start">
        <Link to="/settings/names/$list/new" params={{ list: 'colors' }}>
          {texts.newColor}
        </Link>
      </Button>
    </fieldset>
  )
}

type ColorwayFieldsProps = {
  row: ColorwayRow
  place: number
  choices: { value: string; label: string }[]
  onChange: (changes: Partial<ColorwayRow>) => void
  onRemove: () => void
}

function ColorwayFields(props: ColorwayFieldsProps) {
  const { row, place, choices, onChange, onRemove } = props
  if (row.archived) {
    const color = choices.find(({ value }) => value === row.color_id)?.label
    return (
      <div className="flex min-h-13 items-center justify-between gap-3">
        <span className="min-w-0 break-words text-muted-foreground">
          {[row.code, color, messages.settings.status.archived]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <Button variant="outline" size="sm" onClick={() => onChange({ archived: false })}>
          {texts.restoreColor}
        </Button>
      </div>
    )
  }

  const label = row.saved ? texts.archiveColor : texts.removeColor
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-end gap-2">
      <FormField
        label={texts.colorNumber}
        autoComplete="off"
        maxLength={20}
        value={row.code}
        onChange={({ target }) => onChange({ code: target.value })}
      />
      <SelectField
        label={messages.color.title}
        choices={choices}
        value={row.color_id}
        onChange={({ target }) => onChange({ color_id: target.value })}
      />
      <Button
        variant="outline"
        className="h-13 w-13 px-0"
        aria-label={label.replace('{place}', String(place))}
        onClick={() => (row.saved ? onChange({ archived: true }) : onRemove())}
      >
        {row.saved ? (
          <Archive aria-hidden className="size-5" />
        ) : (
          <X aria-hidden className="size-5" />
        )}
      </Button>
    </div>
  )
}
