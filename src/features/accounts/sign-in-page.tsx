import { useMutation } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccountForm } from './account-form'
import { signIn } from './account-requests'
import { signInRules } from './form-rules'
import { useSession } from './session'

export function SignInPage() {
  const client = useClient()
  const { session, notice } = useSession()
  const form = useRulesForm(signInRules, { username: '', password: '' })
  const attempt = useMutation({
    mutationFn: (values: { username: string; password: string }) =>
      signIn(client, values),
  })

  if (session) return <Navigate to="/" replace />

  return (
    <ScreenMessage
      withMark
      title={messages.signIn.title}
      body={notice ? messages.signIn[notice] : undefined}
    >
      <AccountForm onSubmit={form.handleSubmit((values) => attempt.mutate(values))}>
        <FormField
          label={messages.field.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={form.formState.errors.username?.message}
          {...form.register('username')}
        />
        <FormField
          label={messages.field.password}
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <FormError error={attempt.error} />
        <Button type="submit" pending={attempt.isPending}>
          {messages.signIn.submit}
        </Button>
      </AccountForm>
      <Button asChild variant="link" size="inline">
        <Link to="/forgot-password">{messages.signIn.forgotPassword}</Link>
      </Button>
      <p className="flex flex-wrap items-center gap-x-2">
        {messages.signIn.noAccount}
        <Button asChild variant="link" size="inline">
          <Link to="/sign-up">{messages.signIn.signUp}</Link>
        </Button>
      </p>
    </ScreenMessage>
  )
}
