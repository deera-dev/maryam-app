import { messages } from '@/shared/messages'

const placeholders = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export function RowSkeleton() {
  return (
    <div
      role="status"
      aria-label={messages.app.loading}
      className="fade-in panel animate-in fill-mode-both px-4 delay-300"
    >
      {placeholders.map((name) => (
        <div
          key={name}
          className="flex min-h-20 flex-col justify-center gap-2 border-b last:border-b-0"
        >
          <div className="h-5 w-40 max-w-full rounded-lg bg-wash" />
          <div className="h-4 w-56 max-w-full rounded-lg bg-wash" />
        </div>
      ))}
    </div>
  )
}
