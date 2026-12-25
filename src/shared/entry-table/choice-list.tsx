import { useEffect, useRef } from 'react'
import { cn } from '@/shared/cn'
import type { Choice } from './directory'

type ChoiceListProps = {
  id: string
  label: string
  choices: Choice[]
  active: number
  onChoose: (choice: Choice) => void
}

export function ChoiceList({ id, label, choices, active, onChoose }: ChoiceListProps) {
  const chosen = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (active >= 0) chosen.current?.scrollIntoView?.({ block: 'nearest' })
  }, [active])

  if (choices.length === 0) return null
  return (
    <div
      id={`${id}-list`}
      role="listbox"
      aria-label={label}
      className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 min-w-full overflow-y-auto rounded-control border bg-card p-1.5 shadow-raised xl:right-auto xl:w-max xl:max-w-96"
    >
      {choices.map((choice, index) => (
        <button
          key={choice.id}
          type="button"
          ref={index === active ? chosen : undefined}
          id={`${id}-${index}`}
          role="option"
          tabIndex={-1}
          aria-selected={index === active}
          className={cn(
            'flex min-h-12 w-full flex-col justify-center rounded-2xl px-3 py-2 text-left hover:bg-wash',
            index === active && 'bg-wash',
          )}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(choice)}
        >
          <span className="break-words font-bold">{choice.label}</span>
          {choice.detail ? (
            <span className="break-words text-muted-foreground">{choice.detail}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
