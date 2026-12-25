import type { ReactNode } from 'react'
import { describeError } from './error-messages'
import { messages } from './messages'
import { ScreenMessage } from './screen-message'
import { Button } from './ui/button'

type RetryMessageProps = {
  error: unknown
  onRetry: () => unknown
  children?: ReactNode
}

function RetryButton({ onRetry }: Pick<RetryMessageProps, 'onRetry'>) {
  return <Button onClick={() => onRetry()}>{messages.error.retry}</Button>
}

export function RetryMessage({ error, onRetry }: RetryMessageProps) {
  return (
    <div
      role="alert"
      className="panel flex w-full max-w-xl flex-col items-start gap-4 p-5"
    >
      <h2 className="font-bold text-lg">{describeError(error)}</h2>
      <RetryButton onRetry={onRetry} />
    </div>
  )
}

export function RetryPage({ error, onRetry, children }: RetryMessageProps) {
  return (
    <ScreenMessage title={describeError(error)}>
      <RetryButton onRetry={onRetry} />
      {children}
    </ScreenMessage>
  )
}
