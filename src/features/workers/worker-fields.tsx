import { Controller, type UseFormReturn } from 'react-hook-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { AccountFields } from './account-fields'
import { SimilarWorkers } from './similar-workers'
import { readKinds, type WorkerInput, type WorkerOutput } from './worker-rules'

const texts = messages.worker

export type WorkerFormState = UseFormReturn<WorkerInput, unknown, WorkerOutput>

type WorkerFieldsProps = { form: WorkerFormState; workerId: string | null }

export function WorkerFields({ form, workerId }: WorkerFieldsProps) {
  const { register, control, formState } = form
  const { errors } = formState
  return (
    <>
      <FormField
        label={texts.code}
        hint={texts.codeHint}
        autoCapitalize="characters"
        autoComplete="off"
        className="uppercase"
        error={errors.code?.message}
        {...register('code')}
      />
      <FormField
        label={texts.name}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <Controller
        control={control}
        name="kinds"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-2">
            <ChoiceChips
              label={texts.kind}
              options={toOptions(texts.kinds)}
              chosen={readKinds(field.value)}
              onChange={(kinds) => field.onChange(kinds.join())}
            />
            {fieldState.error ? (
              <p role="alert" className="text-destructive">
                {fieldState.error.message}
              </p>
            ) : null}
          </div>
        )}
      />
      <FormField
        label={texts.phone}
        type="tel"
        autoComplete="off"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <AccountFields form={form} />
      <SimilarWorkers control={control} workerId={workerId} />
      <TextAreaField
        label={texts.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
