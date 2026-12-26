import type { ComponentProps } from 'react'

type SwitchFieldProps = Omit<ComponentProps<'input'>, 'type' | 'value'> & {
  label: string
  choices: { value: string; label: string }[]
  chosen?: string
}

export function SwitchField({ label, choices, chosen, ...props }: SwitchFieldProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 px-5 font-semibold text-muted-foreground">{label}</legend>
      <div className="flex gap-1 rounded-[2rem] bg-wash p-1.5">
        {choices.map(({ value, label: text }) => (
          <label
            key={value}
            className="press flex min-h-13 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full px-2 text-center font-bold has-checked:bg-chosen has-checked:text-on-chosen has-checked:shadow-card has-focus-visible:ring-[3px] has-focus-visible:ring-primary/50"
          >
            <input
              type="radio"
              value={value}
              className="sr-only"
              {...(chosen === undefined ? {} : { checked: chosen === value })}
              {...props}
            />
            <span className="min-w-0 break-words">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
