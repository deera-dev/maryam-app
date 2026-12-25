import { messages } from './messages'

export function Loading() {
  return (
    <div
      role="status"
      aria-label={messages.app.loading}
      className="fade-in animate-in fill-mode-both flex flex-col gap-4 py-10 delay-300"
    >
      <div className="h-8 w-40 max-w-full rounded-md bg-foreground/10" />
      <div className="h-6 w-64 max-w-full rounded-md bg-foreground/10" />
    </div>
  )
}
