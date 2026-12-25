import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const texts = messages.entryTable

export type MissingItem = { key: string; label: string }

type MissingPanelProps = {
  hint: string
  items: MissingItem[]
  onRegister?: ((keys: string[]) => void) | undefined
  children?: ReactNode
}

export function MissingPanel({ hint, items, onRegister, children }: MissingPanelProps) {
  if (items.length === 0) return null
  return (
    <section
      aria-label={texts.missing}
      className="panel in-[form:has([role=combobox]:focus)]:hidden flex min-w-0 flex-col gap-3 px-5 py-5"
    >
      <h2 className="title text-2xl">{texts.missing}</h2>
      <p className="max-w-xl text-muted-foreground">{hint}</p>
      <ul className="flex flex-col">
        {items.map(({ key, label }) => (
          <li
            key={key}
            className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t py-2"
          >
            <span className="min-w-0 break-words font-bold">{label}</span>
            {onRegister ? (
              <Button
                variant="outline"
                size="sm"
                aria-label={`${texts.register} ${label}`}
                onClick={() => onRegister([key])}
              >
                <Plus aria-hidden className="size-5" />
                {texts.register}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      {children}
      {onRegister && items.length > 1 ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => onRegister(items.map(({ key }) => key))}
        >
          {texts.registerAll}
        </Button>
      ) : null}
    </section>
  )
}
