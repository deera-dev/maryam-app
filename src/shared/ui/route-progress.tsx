import { useRouterState } from '@tanstack/react-router'
import { messages } from '@/shared/messages'

export function ProgressLine() {
  return (
    <div
      role="progressbar"
      aria-label={messages.app.loading}
      className="fade-in fill-mode-both fixed inset-x-0 top-0 z-50 h-1 animate-in overflow-hidden delay-300"
    >
      <div className="h-full w-1/2 animate-route-progress bg-on-satin motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  )
}

export function RouteProgress() {
  const moving = useRouterState({ select: ({ status }) => status === 'pending' })
  return moving ? <ProgressLine /> : null
}
