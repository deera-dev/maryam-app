import { useMutation } from '@tanstack/react-query'
import { Link, Navigate, useNavigate } from '@tanstack/react-router'
import { useId } from 'react'
import { useClient } from '@/lib/supabase'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { controlClasses, FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccountForm } from './account-form'
import { signIn, signUp } from './account-requests'
import { brandFromAddress, sampleBrands } from './brand'
import { signUpRules } from './form-rules'
import { useSession } from './session'

export function SignUpPage() {
  const client = useClient()
  const navigate = useNavigate()
  const { session } = useSession()
  const brandId = useId()
  const brand = brandFromAddress(window.location.hostname)
  const form = useRulesForm(signUpRules, {
    username: '',
    password: '',
    brandSubdomain: brand ?? sampleBrands[0]?.subdomain ?? '',
  })
  const { errors } = form.formState

  const attempt = useMutation({
    mutationFn: async (values: Parameters<typeof signUp>[1]) => {
      try {
        await signUp(client, values)
      } catch (error) {
        if (readErrorCode(error) !== 'username_taken') throw error
        const message = messages.check.usernameTaken
        return form.setError('username', { message }, { shouldFocus: true })
      }
      await signIn(client, values).catch(() => navigate({ to: '/sign-in' }))
    },
  })

  if (session) return <Navigate to="/" replace />
  return (
    <ScreenMessage title={messages.signUp.title} body={messages.signUp.body}>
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
