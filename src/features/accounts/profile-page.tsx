import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm, type DraftKey } from '@/shared/drafts/draft-form'
import { optionalPhone, requiredText } from '@/shared/form-rules'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { FormField } from '@/shared/ui/form-field'

const profileRules = z.object({
  full_name: requiredText(100),
  phone: optionalPhone,
  birth_date: z
    .string()
    .refine(
      (value) =>
        !value ||
        (value >= '1900-01-01' && value <= new Date().toISOString().slice(0, 10)),
      messages.profile.checkBirthDate,
    ),
})

const labels = {
  full_name: messages.profile.fullName,
  phone: messages.profile.phone,
  birth_date: messages.profile.birthDate,
}

async function loadProfile(client: AppClient, username: string) {
  const { data, error } = await client
    .from('staff')
    .select('id, full_name, phone, birth_date')
    .eq('username', username)
    .single()
  if (error) throw error
  return data
}

async function saveProfile(
  client: AppClient,
  { birth_date, ...profile }: z.output<typeof profileRules>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_profile', {
    ...profile,
    ...(birth_date ? { birth_date } : {}),
    ...draft,
  })
  if (error) throw error
}

export function ProfilePage() {
  const client = useClient()
  const navigate = useNavigate()
  const { brand, username } = useCurrentStaff()
  const profile = useQuery({
    queryKey: ['profile', username],
    queryFn: () => loadProfile(client, username),
  })

  if (profile.isError) {
    return <RetryPage error={profile.error} onRetry={() => profile.refetch()} />
  }
  if (!profile.data) return <LoadingPage />

  return (
    <ScreenMessage
      title={messages.profile.title}
      body={username}
      back={<BackLink to="/account">{messages.account.title}</BackLink>}
    >
      <DraftForm
        target={{ brandId: brand.id, formName: 'profile', recordId: profile.data.id }}
        rules={profileRules}
        labels={labels}
        load={async () => {
          const { full_name, phone, birth_date } = await loadProfile(client, username)
          return {
            full_name: full_name ?? '',
            phone: phone ?? '',
            birth_date: birth_date ?? '',
          }
        }}
        save={(values, draft) => saveProfile(client, values, draft)}
        onSaved={() => navigate({ to: '/account' })}
      >
        {({ register, formState: { errors } }) => (
          <>
            <FormField
              label={labels.full_name}
              autoComplete="name"
              error={errors.full_name?.message}
              {...register('full_name')}
            />
            <FormField
              label={labels.phone}
              type="tel"
              autoComplete="tel"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <FormField
              label={labels.birth_date}
              type="date"
              autoComplete="bday"
              error={errors.birth_date?.message}
              {...register('birth_date')}
            />
          </>
        )}
      </DraftForm>
    </ScreenMessage>
  )
}
