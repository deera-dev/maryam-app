import { type ReactNode, useId } from 'react'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'

export const resultRowClasses =
  'flex min-h-14 items-center gap-3 press rounded-3xl px-3 py-2 text-left font-semibold outline-none hover:bg-wash focus-visible:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50'

export function ResultIcon({ name }: { name: IconName }) {
  return (
    <span className="satin flex size-11 shrink-0 items-center justify-center self-start rounded-2xl bg-tile tile-lift">
      <Icon name={name} filled className="size-6.5 text-satin-icon" />
    </span>
  )
}

export function ResultGroup({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="px-3 font-semibold text-muted-foreground">
        {title}
      </h2>
      <ul aria-labelledby={id} className="panel p-2">
        {children}
      </ul>
    </section>
  )
}
