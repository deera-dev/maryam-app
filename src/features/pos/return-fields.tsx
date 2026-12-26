import { Controller, type UseFormReturn } from 'react-hook-form'
import { messages } from '@/shared/messages'
import { ReturnedGoodsFields } from '@/shared/sale-goods/returned-goods-fields'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { ReturnInput, ReturnOutput } from './return-rules'
import type { Sale } from './sale-requests'

const texts = messages.salesReturn

type ReturnFieldsProps = {
  sale: Sale
  form: UseFormReturn<ReturnInput, unknown, ReturnOutput>
}

export function ReturnFields({ sale, form }: ReturnFieldsProps) {
  const { control, register, formState } = form
  return (
    <>
      <Controller
        control={control}
        name="items"
        render={({ field, fieldState }) => (
          <ReturnedGoodsFields
            lines={sale.lines.map(({ line_number, code, size_name, items }) => ({
              key: line_number,
              name: `${code} ${size_name}`,
              items,
            }))}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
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
        error={formState.errors.reason?.message}
        {...register('reason')}
      />
    </>
  )
}
