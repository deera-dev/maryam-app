import { messages } from '@/shared/messages'

export type Tick = { checked: boolean; onChange: () => void } | null

export function TickBox({ code, tick }: { code: string; tick: Tick }) {
  if (!tick) return <span className="block size-12 shrink-0" />
  return (
    <label className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full has-focus-visible:ring-[3px] has-focus-visible:ring-primary/50">
      <input
        type="checkbox"
        className="size-6 cursor-pointer accent-primary outline-none"
        aria-label={messages.production.pick.replace('{code}', code)}
        checked={tick.checked}
        onChange={tick.onChange}
      />
    </label>
  )
}
