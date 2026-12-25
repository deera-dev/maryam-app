import { useMutation } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccountForm } from './account-form'
import { forgotPasswordRules } from './form-rules'
import { askForPassword, type Ticket, useTicket } from './password-request'
import { PasswordRequestProgress } from './password-request-progress'
import { useSession } from './session'

export function ForgotPasswordPage() {
  const { session } = useSession()
  const [ticket, changeTicket] = useTicket()

  if (session === undefined) return <LoadingPage />
  if (session) return <Navigate to="/" replace />
  return ticket ? (
    <PasswordRequestProgress ticket={ticket} onForget={() => changeTicket(null)} />
  ) : (
    <AskForPassword onAsked={changeTicket} />
  )
}

function AskForPassword({ onAsked }: { onAsked: (ticket: Ticket) => void }) {
  const client = useClient()
  const form = useRulesForm(forgotPasswordRules, { username: '' })
  const ask = useMutation({
    mutationFn: (username: string) => askForPassword(client, username),
    onSuccess: onAsked,
  })

  return (
    <ScreenMessage
      withMark
      title={messages.forgotPassword.title}
      body={messages.forgotPassword.body}
    >
      <AccountForm onSubmit={form.handleSubmit(({ username }) => ask.mutate(username))}>
        <FormField
          label={messages.field.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={form.formState.errors.username?.message}
          {...form.register('username')}
        />
        <FormError error={ask.error} />
        <Button type="submit" pending={ask.isPending}>
          {messages.forgotPassword.submit}
        </Button>
      </AccountForm>
      <p className="flex flex-wrap items-center gap-x-2">
        {messages.forgotPassword.remembered}
        <Button asChild variant="link" size="inline">
          <Link to="/sign-in">{messages.signIn.title}</Link>
        </Button>
      </p>
    </ScreenMessage>
  )
}
