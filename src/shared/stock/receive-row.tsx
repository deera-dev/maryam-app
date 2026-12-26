import { Link, type LinkProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

type ReceiveLinkProps = { name: string; page: Pick<LinkProps, 'to' | 'params'> }

export function ReceiveLink({ name, page }: ReceiveLinkProps) {
  return (
    <Button asChild variant="outline" size="sm">
      <Link
        {...page}
        aria-label={messages.receiving.receiveNamed.replace('{name}', name)}
      >
        {messages.receiving.receive}
      </Link>
    </Button>
  )
}

export function ReceiveRow({
  action,
  children,
}: {
  action: ReactNode
  children: ReactNode
}) {
  return (
    <>
      {children}
      {action ? <div className="pb-4">{action}</div> : null}
    </>
  )
}
