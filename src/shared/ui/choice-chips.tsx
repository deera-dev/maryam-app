import { Check } from 'lucide-react'

type ChoiceChipsProps = {
  label: string
  options: readonly { value: string; label: string }[]
  chosen: readonly string[]
  onChange: (values: string[]) => void
  disabled?: boolean
  hint?: string | undefined
}

export function ChoiceChips({
  label,
  options,
  chosen,
  onChange,
  disabled = false,
  hint,
}: ChoiceChipsProps) {
  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-control border border-field-border bg-field px-4 py-2 font-semibold has-checked:border-primary has-checked:bg-primary has-checked:shadow-raised has-disabled:cursor-default has-disabled:opacity-50 has-checked:text-primary-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-primary/50"
          >
            <input
              type="checkbox"
              className="peer sr-only"
              checked={chosen.includes(option.value)}
              onChange={({ target }) =>
                onChange(
                  target.checked
                    ? [...chosen, option.value]
                    : chosen.filter((value) => value !== option.value),
                )
              }
            />
            <Check aria-hidden className="hidden size-5 shrink-0 peer-checked:block" />
            <span className="min-w-0 break-words">{option.label}</span>
          </label>
        ))}
      </div>
      {hint ? <p className="text-muted-foreground">{hint}</p> : null}
    </fieldset>
  )
}
