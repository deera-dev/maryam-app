import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'

export function HomePage() {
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

export function ErrorPage({ reset }: Pick<ErrorComponentProps, 'reset'>) {
  return (
    <ScreenMessage title={messages.error.generic}>
      <Button onClick={reset}>{messages.error.retry}</Button>
    </ScreenMessage>
  )
}
