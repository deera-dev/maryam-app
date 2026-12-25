import { Check, ChevronRight } from 'lucide-react'
import { Sheet } from '@/shared/ui/sheet'

export const rowClasses =
  'flex min-h-14 w-full items-center justify-between gap-4 border-b py-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50'

type ChoiceRowProps<Value extends string> = {
  name: string
  title: string
  chosen: Value
  choices: { value: Value; label: string }[]
  onChoose: (value: Value) => void
}

export function ChoiceRow<Value extends string>({
  name,
  title,
  chosen,
  choices,
  onChoose,
}: ChoiceRowProps<Value>) {
  return (
    <Sheet
      name={name}
      title={title}
      trigger={
        <button type="button" className={rowClasses}>
          <span className="font-semibold">{title}</span>
          <span className="flex min-w-0 items-center gap-2 text-right text-muted-foreground">
            {choices.find(({ value }) => value === chosen)?.label}
            <ChevronRight aria-hidden className="size-5 shrink-0" />
          </span>
        </button>
      }
    >
      {(close) => (
        <div>
          {choices.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === chosen}
              className={rowClasses}
              onClick={() => {
                onChoose(value)
                close()
              }}
            >
              <span className="font-semibold">{label}</span>
              {value === chosen ? (
                <Check aria-hidden className="size-6 text-primary" />
              ) : null}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}
