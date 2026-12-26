import { Tabs as Primitive } from 'radix-ui'
import type { ReactNode } from 'react'

type TabsProps = {
  tabs: { id: string; label: string; content: ReactNode }[]
  first?: string | undefined
}

export function Tabs({ tabs, first = tabs[0]?.id }: TabsProps) {
  return (
    <Primitive.Root defaultValue={first}>
      <Primitive.List className="flex gap-1 rounded-[2rem] bg-wash p-1.5 sm:self-start">
        {tabs.map(({ id, label }) => (
          <Primitive.Trigger
            key={id}
            value={id}
            className="press min-h-13 min-w-0 flex-1 rounded-full px-2 font-semibold text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 data-[state=active]:bg-chosen data-[state=active]:shadow-card data-[state=active]:font-bold data-[state=active]:text-on-chosen sm:flex-none sm:px-6"
          >
            {label}
          </Primitive.Trigger>
        ))}
      </Primitive.List>
      {tabs.map(({ id, content }) => (
        <Primitive.Content key={id} value={id} className="pt-5 outline-none">
          {content}
        </Primitive.Content>
      ))}
    </Primitive.Root>
  )
}
