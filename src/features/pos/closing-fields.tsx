import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { previewClosing } from './closing-requests'
import {
  type ClosingInput,
  type ClosingOutput,
  describeDifference,
} from './closing-rules'
import { DrawerFacts } from './drawer-facts'

const texts = messages.cashClosing

type ClosingFieldsProps = {
  form: UseFormReturn<ClosingInput, unknown, ClosingOutput>
  stores: { value: string; label: string }[]
  onRecorded: (amount: number | null) => void
}

export function ClosingFields({ form, stores, onRecorded }: ClosingFieldsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { register, control, watch, formState } = form
  const { errors } = formState
  const locationId = watch('location_id')
  const counted = watch('counted')
  const drawer = useQuery({
    queryKey: ['sales', 'drawer', brand.id, locationId],
    queryFn: () => previewClosing(client, brand.id, locationId),
    enabled: locationId !== '',
    refetchOnMount: 'always',
  })
  const recorded = drawer.data?.recorded_amount ?? null
  useEffect(() => onRecorded(recorded), [recorded, onRecorded])
  const difference =
    recorded === null || counted === '' ? null : Number(counted) - recorded

  return (
    <>
      {stores.length > 1 ? (
        <SelectField
          label={messages.sale.store}
          error={errors.location_id?.message}
          choices={[{ value: '', label: messages.form.choose }, ...stores]}
          {...register('location_id')}
        />
      ) : (
        <p className="font-semibold">{stores[0]?.label}</p>
      )}
      {drawer.data?.last_closed_at ? (
        <p className="text-muted-foreground">
          {texts.lastClosed.replace(
            '{time}',
            formatDayAndTime(drawer.data.last_closed_at),
          )}
        </p>
      ) : null}
      <Controller
        control={control}
        name="counted"
        render={({ field, fieldState }) => (
          <MoneyField
            label={texts.counted}
            error={fieldState.error?.message}
            mayBeZero
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {drawer.isError ? (
        <RetryMessage error={drawer.error} onRetry={() => drawer.refetch()} />
      ) : null}
      {drawer.data && difference !== null ? (
        <>
          <p role="status" className="flex flex-col px-1">
            <span className="font-semibold text-muted-foreground">
              {texts.difference}
            </span>
            <span className="title text-2xl">{describeDifference(difference)}</span>
          </p>
          <DrawerFacts drawer={drawer.data} isFirst={!drawer.data.last_closed_at} />
        </>
      ) : null}
      <TextAreaField
        label={difference ? texts.note : texts.noteOptional}
        hint={difference ? texts.noteHint : undefined}
        maxLength={500}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
