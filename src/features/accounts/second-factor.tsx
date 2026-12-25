import { useMutation, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { AccountForm } from './account-form'
import { findCodeAppFactor, sendCode, startCodeApp } from './account-requests'
import { codeRules } from './form-rules'
import { useRulesForm } from './use-rules-form'

type SecondFactorProps = { onDone: () => unknown }

export function SecondFactor({ onDone }: SecondFactorProps) {
  const client = useClient()
  const factor = useQuery({
    queryKey: ['code-app-factor'],
    queryFn: () => findCodeAppFactor(client),
  })

  if (factor.isError) {
    return <RetryMessage error={factor.error} onRetry={() => factor.refetch()} />
  }
  if (factor.data === undefined) return <Loading />
  if (factor.data === null) return <CodeAppSetup onDone={onDone} />
  return (
    <ScreenMessage title={messages.secondFactor.title} body={messages.secondFactor.body}>
      <CodeForm factorId={factor.data} onDone={onDone} />
      <p className="text-muted-foreground">{messages.secondFactor.lost}</p>
    </ScreenMessage>
  )
}

function CodeAppSetup({ onDone }: SecondFactorProps) {
  const client = useClient()
  const setup = useMutation({ mutationFn: () => startCodeApp(client), gcTime: 0 })

  if (!setup.data) {
    return (
      <ScreenMessage
        title={messages.secondFactor.setupTitle}
        body={messages.secondFactor.setupBody}
      >
        <FormError error={setup.error} />
        <Button pending={setup.isPending} onClick={() => setup.mutate()}>
          {messages.secondFactor.setupStart}
        </Button>
      </ScreenMessage>
    )
  }

  const { factorId, qr_code, secret, uri } = setup.data
  return (
    <ScreenMessage
      title={messages.secondFactor.setupTitle}
      body={messages.secondFactor.scan}
    >
      <img
        src={qr_code}
        alt={messages.secondFactor.scanAlt}
        className="size-52 rounded-control bg-paper p-2"
      />
      <Button asChild variant="outline">
        <a href={uri}>{messages.secondFactor.samePhone}</a>
      </Button>
      <p className="max-w-full">
        {messages.secondFactor.typeKey}{' '}
        <span className="break-all font-bold tracking-wide">{secret}</span>
      </p>
      <CodeForm factorId={factorId} onDone={onDone} />
    </ScreenMessage>
  )
}

function CodeForm({ factorId, onDone }: SecondFactorProps & { factorId: string }) {
  const client = useClient()
  const form = useRulesForm(codeRules, { code: '' })
  const check = useMutation({
    mutationFn: ({ code }: { code: string }) => sendCode(client, factorId, code),
    onSuccess: onDone,
  })

  return (
    <AccountForm onSubmit={form.handleSubmit((values) => check.mutate(values))}>
      <FormField
        label={messages.field.code}
        inputMode="numeric"
        autoComplete="one-time-code"
        error={form.formState.errors.code?.message}
        {...form.register('code')}
      />
      <FormError error={check.error} />
      <Button type="submit" pending={check.isPending}>
        {messages.secondFactor.submit}
      </Button>
    </AccountForm>
  )
}
