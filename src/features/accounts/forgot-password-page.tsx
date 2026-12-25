import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { AccountForm } from './account-form'
import { sendPasswordLink } from './account-requests'
import { CheckEmail } from './check-email'
import { forgotPasswordRules } from './form-rules'
import { useRulesForm } from './use-rules-form'

export function ForgotPasswordPage() {
  const client = useClient()
  const form = useRulesForm(forgotPasswordRules, { email: '' })
  const request = useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      await sendPasswordLink(client, email)
      return email
    },
  })

  if (request.data) {
    return (
      <CheckEmail body={messages.forgotPassword.checkEmailBody} email={request.data} />
    )
  }

  return (
    <ScreenMessage
      title={messages.forgotPassword.title}
      body={messages.forgotPassword.body}
    >
      <AccountForm onSubmit={form.handleSubmit((values) => request.mutate(values))}>
        <FormField
          label={messages.field.email}
          type="email"
          autoComplete="email"
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <FormError error={request.error} />
        <Button type="submit" pending={request.isPending}>
          {messages.forgotPassword.submit}
        </Button>
      </AccountForm>
      <Button asChild variant="link" size="inline">
        <Link to="/sign-in">{messages.forgotPassword.backToSignIn}</Link>
      </Button>
    </ScreenMessage>
  )
}
