import { messages } from '@/shared/messages'

const placeholders = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export function RowSkeleton() {
  return (
    <div
      role="status"
      aria-label={messages.app.loading}
      className="fade-in animate-in fill-mode-both delay-300"
    >
      {placeholders.map((name) => (
        <div key={name} className="flex min-h-18 flex-col justify-center gap-2 border-b">
          <div className="h-5 w-40 max-w-full rounded-lg bg-field" />
          <div className="h-5 w-64 max-w-full rounded-lg bg-field" />
        </div>
      ))}
    </div>
  )
}
