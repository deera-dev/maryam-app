import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah, today } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { findModelRates, saveFinishingRates } from './rate-requests'
import { listTasksInOrder } from './task-requests'
import { rateRules, readTypedRates, writeRates } from './typed-rates'

const texts = messages.finishingRate

export function RateForm({ modelId }: { modelId: string | null }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const tasks = useQuery({
    queryKey: ['finishing_tasks', brand.id, 'rates'],
    queryFn: () => listTasksInOrder(client, brand.id),
  })

  if (tasks.data === undefined) {
    return tasks.isError ? (
      <RetryMessage error={tasks.error} onRetry={() => tasks.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (tasks.data.length === 0) return <p>{messages.finishingTask.empty}</p>

  async function load() {
    const [latest, special] = await Promise.all([
      listTasksInOrder(client, brand.id),
      modelId ? findModelRates(client, brand.id, modelId) : null,
    ])
    return {
      rates: writeRates(
        latest.map(({ id, amount }) => ({
          id,
          amount: special ? special.get(id) : amount,
        })),
      ),
      effective_from: today(),
    }
  }

  return (
    <DraftForm
      target={{
        brandId: brand.id,
        formName: modelId ? 'finishing_model_rates' : 'finishing_rates',
        recordId: modelId ?? brand.id,
      }}
      rules={rateRules}
      labels={{ rates: texts.title, effective_from: messages.wageRate.from }}
      load={load}
      save={(values, draft) =>
        saveFinishingRates(client, { brandId: brand.id, modelId, ...values }, draft)
      }
      onSaved={() => refreshRecords(queryClient)}
    >
      {({ watch, setValue, register, formState: { errors, isSubmitted } }) => {
        const typed = readTypedRates(watch('rates'))
        return (
          <>
            {tasks.data.map(({ id, name, amount }) => (
              <MoneyField
                key={id}
                label={name}
                hint={
                  modelId && amount !== null
                    ? texts.baseIs.replace('{amount}', formatRupiah(amount))
                    : undefined
                }
                value={typed[id] ?? ''}
                onChange={(value) =>
                  setValue('rates', JSON.stringify({ ...typed, [id]: value }), {
                    shouldValidate: isSubmitted,
                  })
                }
              />
            ))}
            {errors.rates?.message ? (
              <p role="alert" className="text-destructive">
                {errors.rates.message}
              </p>
            ) : null}
            <FormField
              label={messages.wageRate.from}
              hint={modelId ? texts.modelFromHint : texts.fromHint}
              type="date"
              min={today()}
              error={errors.effective_from?.message}
              {...register('effective_from')}
            />
          </>
        )
      }}
    </DraftForm>
  )
}
