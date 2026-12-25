import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { newPasswordRule, newUsernameRule } from '@/shared/credential-rules'
import { useCurrentStaff } from '@/shared/current-staff'
import { readErrorCode } from '@/shared/error-messages'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccessFields } from './access-fields'
import { BackToList } from './back-to-list'
import { createStaff, type NewStaff, type StaffAccess } from './staff-requests'
import { announce, useStaffChange } from './use-staff-change'
import { useStores } from './use-stores'

const rules = z.object({ username: newUsernameRule, password: newPasswordRule })
const noAccess: StaffAccess = { roles: [], location_ids: [], permissions: [] }

export function NewStaffPage() {
  const { brand } = useCurrentStaff()
  const stores = useStores(brand.id)

  if (!brand.is_owner) {
    return <ScreenMessage title={messages.staff.ownerCreates} back={<BackToList />} />
  }
  if (stores.data === undefined) {
    return stores.isError ? (
      <RetryPage error={stores.error} onRetry={() => stores.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return (
    <section className="flex flex-col gap-6 pb-6">
      <ScreenHeader title={messages.staff.create} back={<BackToList />}>
        <p className="max-w-xl">{messages.staff.createBody}</p>
      </ScreenHeader>
      <NewStaffForm key={brand.id} brandId={brand.id} stores={stores.data} />
    </section>
  )
}

type NewStaffFormProps = {
  brandId: string
  stores: { value: string; label: string }[]
}

function NewStaffForm({ brandId, stores }: NewStaffFormProps) {
  const navigate = useNavigate()
  const [access, setAccess] = useState(noAccess)
  const form = useRulesForm(rules, { username: '', password: '' })
  const { errors } = form.formState
  const create = useStaffChange<NewStaff, string>({
    change: (client, staff) => createStaff(client, brandId, staff),
    onDone: (staffId) => {
      announce(messages.staff.created)
      return navigate({ to: '/staff/$staffId', params: { staffId }, replace: true })
    },
  })
  const nameTaken = readErrorCode(create.error) === 'username_taken'

  const submit = form.handleSubmit((login) =>
    create.mutate(
      { ...login, ...access },
      {
        onError: (error) => {
          if (readErrorCode(error) !== 'username_taken') return
          const message = messages.check.usernameTaken
          form.setError('username', { message }, { shouldFocus: true })
        },
      },
    ),
  )

  return (
    <form noValidate onSubmit={submit} className="flex max-w-xl flex-col gap-6">
      <FormField
        label={messages.field.username}
        hint={messages.field.usernameHint}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.username?.message}
        {...form.register('username')}
      />
      <FormField
        label={messages.staff.firstPassword}
        hint={messages.field.passwordHint}
        type="password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <AccessFields
        access={access}
        onChange={setAccess}
        stores={stores}
        canGivePermissions
      />
      <FormError error={nameTaken ? null : create.error} />
      <Button type="submit" pending={create.isPending}>
        {messages.staff.create}
      </Button>
    </form>
  )
}
