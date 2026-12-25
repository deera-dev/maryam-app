import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'

const texts = messages.list

export function describeDates([from = '', until = '']: string[]) {
  if (from && until) {
    return texts.between
      .replace('{from}', formatDay(from))
      .replace('{until}', formatDay(until))
  }
  if (from) return texts.since.replace('{date}', formatDay(from))
  return until ? texts.before.replace('{date}', formatDay(until)) : null
}

type DateRangeProps = {
  label: string
  chosen: string[]
  onChange: (values: string[]) => void
}

export function DateRange({ label, chosen, onChange }: DateRangeProps) {
  const [from = '', until = ''] = chosen
  const change = (next: [string, string]) => onChange(next.some(Boolean) ? next : [])
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="grid gap-3 min-[420px]:grid-cols-2">
        <FormField
          label={texts.from}
          type="date"
          value={from}
          max={until || undefined}
          onChange={({ target }) => change([target.value, until])}
        />
        <FormField
          label={texts.until}
          type="date"
          value={until}
          min={from || undefined}
          onChange={({ target }) => change([from, target.value])}
        />
      </div>
    </fieldset>
  )
}
