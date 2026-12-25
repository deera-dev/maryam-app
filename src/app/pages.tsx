import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { MissingPageError } from './lazy-page'
import { MissingPage } from './missing-page'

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
  if (error instanceof MissingPageError) return <MissingPage error={error} />
  return <RetryPage error={error} onRetry={reset} />
}
