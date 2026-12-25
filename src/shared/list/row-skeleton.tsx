import { messages } from '@/shared/messages'

const placeholders = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export function RowSkeleton() {
  return (
    <div
      role="status"
      aria-label={messages.app.loading}
      className="fade-in flex animate-in flex-col gap-2.5 fill-mode-both delay-300"
    >
      {placeholders.map((name) => (
        <div
          key={name}
          className="panel flex min-h-21 flex-col justify-center gap-2 px-5"
        >
          <div className="h-5 w-40 max-w-full rounded-full bg-wash" />
          <div className="h-4 w-56 max-w-full rounded-full bg-wash" />
        </div>
      ))}
    </div>
  )
}
