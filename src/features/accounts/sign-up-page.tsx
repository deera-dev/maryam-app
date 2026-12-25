import { useMutation } from '@tanstack/react-query'
import { Link, Navigate } from '@tanstack/react-router'
import { useId } from 'react'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { controlClasses, FormField } from '@/shared/ui/form-field'
import { AccountForm } from './account-form'
import { isUsernameAvailable, signUp } from './account-requests'
import { brandFromAddress, sampleBrands } from './brand'
import { CheckEmail } from './check-email'
import { signUpRules } from './form-rules'
import { useSession } from './session'
import { useRulesForm } from './use-rules-form'

export function SignUpPage() {
  const client = useClient()
  const { session } = useSession()
  const brandId = useId()
  const brand = brandFromAddress(window.location.hostname)
  const form = useRulesForm(signUpRules, {
    email: '',
    username: '',
    password: '',
    brandSubdomain: brand ?? sampleBrands[0]?.subdomain ?? '',
  })
  const { errors } = form.formState

  const attempt = useMutation({
    mutationFn: async (values: Parameters<typeof signUp>[1]) => {
      if (!(await isUsernameAvailable(client, values.username))) {
        form.setError(
          'username',
          { message: messages.check.usernameTaken },
          { shouldFocus: true },
        )
        return null
      }
      await signUp(client, values)
      return values.email
    },
  })

  if (session) return <Navigate to="/" replace />
  if (attempt.data) {
    return (
      <CheckEmail body={messages.signUp.checkEmailBody} email={attempt.data}>
        <p className="text-muted-foreground">{messages.signUp.noEmail}</p>
      </CheckEmail>
    )
  }

  return (
    <ScreenMessage title={messages.signUp.title}>
      <AccountForm onSubmit={form.handleSubmit((values) => attempt.mutate(values))}>
        {brand ? null : (
          <div className="flex flex-col gap-2">
            <label htmlFor={brandId} className="font-medium">
              {messages.field.brand}
            </label>
            <select
              id={brandId}
              className={controlClasses}
              {...form.register('brandSubdomain')}
            >
              {sampleBrands.map(({ subdomain, name }) => (
                <option key={subdomain} value={subdomain}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}
        <FormField
          label={messages.field.email}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <FormField
          label={messages.field.username}
          hint={messages.field.usernameHint}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.username?.message}
          {...form.register('username')}
        />
        <FormField
          label={messages.field.password}
          hint={messages.field.passwordHint}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...form.register('password')}
        />
        <FormError error={attempt.error} />
        <Button type="submit" pending={attempt.isPending}>
          {messages.signUp.submit}
        </Button>
      </AccountForm>
      <p className="flex flex-wrap items-center gap-x-2">
        {messages.signUp.haveAccount}
        <Button asChild variant="link" size="inline">
          <Link to="/sign-in">{messages.signIn.title}</Link>
        </Button>
      </p>
    </ScreenMessage>
  )
}
