import type { UseFormReturn } from 'react-hook-form'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Stepper } from '@/shared/ui/stepper'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import {
  everythingLeft,
  type ReturnInput,
  type ReturnOutput,
  readAmounts,
} from './return-rules'
import type { Sale } from './sale-requests'

const texts = messages.salesReturn

type ReturnFieldsProps = {
  sale: Sale
  form: UseFormReturn<ReturnInput, unknown, ReturnOutput>
}

export function ReturnFields({ sale, form }: ReturnFieldsProps) {
  const { register, watch, setValue, formState } = form
  const { errors, isSubmitted } = formState
  const amounts = readAmounts(watch('items'))

  function change(next: Record<string, number>) {
    setValue('items', JSON.stringify(next), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => change(everythingLeft(sale))}
      >
        {texts.everything}
      </Button>
      {sale.lines.map((line) => (
        <fieldset
          key={line.line_number}
          className="panel flex min-w-0 flex-col gap-4 p-5"
        >
          <legend className="sr-only">{`${line.code} ${line.size_name}`}</legend>
          <p aria-hidden className="font-bold text-lg">
            {`${line.code} ${line.size_name}`}
          </p>
          {line.items.map(({ id, color_name, quantity, returned }) =>
            quantity > returned ? (
              <Stepper
                key={id}
                label={color_name}
                hint={texts.sold.replace('{amount}', formatNumber(quantity - returned))}
                value={amounts[id] ?? 0}
                max={quantity - returned}
                onChange={(amount) => change({ ...amounts, [id]: amount })}
              />
            ) : (
              <p key={id} className="text-muted-foreground">
                {texts.allReturned.replace('{color}', () => color_name)}
              </p>
            ),
          )}
        </fieldset>
      ))}
      {errors.items ? (
        <p role="alert" className="px-5 text-destructive">
          {errors.items.message}
        </p>
      ) : null}
      <SwitchField
        label={texts.refund}
        choices={(['cash', 'transfer'] as const).map((value) => ({
          value,
          label: messages.sale.methods[value],
        }))}
        {...register('refund_method')}
      />
      <TextAreaField
        label={texts.reason}
        maxLength={500}
        error={errors.reason?.message}
        {...register('reason')}
      />
    </>
  )
}
