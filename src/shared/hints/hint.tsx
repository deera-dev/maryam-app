import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { type HintName, useHints } from './use-hints'

export function Hint({ name }: { name: HintName }) {
  const { isRead, markRead } = useHints()
  if (isRead(name)) return null
  return (
    <aside
      aria-label={messages.hints.title}
      className="flex w-full max-w-xl items-center gap-3 rounded-card border-2 border-accent border-dashed bg-card py-2.5 pr-2.5 pl-5"
    >
      <p className="min-w-0 flex-1">{messages.hints.texts[name]}</p>
      <Button variant="outline" size="sm" onClick={() => markRead(name)}>
        {messages.hints.gotIt}
      </Button>
    </aside>
  )
}
