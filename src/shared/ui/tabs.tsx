import { Tabs as Primitive } from 'radix-ui'
import type { ReactNode } from 'react'

type TabsProps = {
  tabs: { id: string; label: string; content: ReactNode }[]
  first?: string | undefined
}

export function Tabs({ tabs, first = tabs[0]?.id }: TabsProps) {
  return (
    <Primitive.Root defaultValue={first}>
      <Primitive.List className="flex flex-wrap gap-x-6 border-b sm:gap-x-8">
        {tabs.map(({ id, label }) => (
          <Primitive.Trigger
            key={id}
            value={id}
            className="-mb-px min-h-13 rounded-t-lg border-transparent border-b-[3px] font-semibold text-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-primary/50 data-[state=active]:border-primary data-[state=active]:font-bold data-[state=active]:text-primary"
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
