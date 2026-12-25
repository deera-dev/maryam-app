import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { useStayHome } from './use-stay-home'

export function HomePage() {
  useStayHome()
  return <ScreenMessage title={messages.home.title} body={messages.home.empty} />
}

export function NotFoundPage() {
  return (
    <ScreenMessage title={messages.notFound.title}>
      <Button asChild>
        <Link to="/">{messages.notFound.backHome}</Link>
      </Button>
    </ScreenMessage>
  )
}

export function ErrorPage({
  error,
  reset,
}: Pick<ErrorComponentProps, 'error' | 'reset'>) {
  return <RetryMessage error={error} onRetry={reset} />
}
