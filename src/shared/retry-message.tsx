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

export function RetryMessage({ error, onRetry, children }: RetryMessageProps) {
  return (
    <ScreenMessage title={describeError(error)}>
      <Button onClick={() => onRetry()}>{messages.error.retry}</Button>
      {children}
    </ScreenMessage>
  )
}
