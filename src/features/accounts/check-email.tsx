import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'

type CheckEmailProps = { body: string; email: string; children?: ReactNode }

export function CheckEmail({ body, email, children }: CheckEmailProps) {
  return (
    <ScreenMessage title={messages.signUp.checkEmail} body={body}>
      <p className="max-w-full break-words font-medium">{email}</p>
      {children}
      <Button asChild variant="outline">
        <Link to="/sign-in">{messages.forgotPassword.backToSignIn}</Link>
      </Button>
    </ScreenMessage>
  )
}
