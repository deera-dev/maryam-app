import { Check, ChevronRight } from 'lucide-react'
import { Sheet } from '@/shared/ui/sheet'

export const rowClasses =
  '-mx-4 flex min-h-15 w-[calc(100%+2rem)] items-center justify-between gap-4 border-b px-4 py-2 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset'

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
        <div className="panel overflow-hidden px-4 *:last:border-b-0">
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
