import { messages } from './messages'
import { ScreenHeader } from './screen-header'

const placeholders = ['first', 'second', 'third']

export function Loading() {
  return (
    <div
      role="status"
      data-loading="part"
      aria-label={messages.app.loading}
      className="fade-in animate-in fill-mode-both flex flex-col gap-4 delay-300 group-data-late/page:animate-none"
    >
      {placeholders.map((name) => (
        <div key={name} className="flex flex-col gap-2">
          <div className="h-5 w-32 max-w-full rounded-full bg-wash" />
          <div className="h-19 w-full max-w-md rounded-control bg-wash" />
        </div>
      ))}
    </div>
  )
}

export function LoadingPage() {
  return (
    <section data-loading="page">
      <div aria-hidden>
        <ScreenHeader title={'\u00a0'} />
      </div>
      <div className="pt-6">
        <Loading />
      </div>
    </section>
  )
}
