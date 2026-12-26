import { Controller, type UseFormReturn } from 'react-hook-form'
import { formatRupiah } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { ReturnedGoodsFields } from '@/shared/sale-goods/returned-goods-fields'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { SelectField } from '@/shared/ui/select-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { Order } from '../orders/order-requests'
import type { OrderReturnInput, OrderReturnOutput } from './return-rules'
import { useReturnWorth } from './use-return-worth'

const texts = messages.orderReturn

export type OrderReturnForm = UseFormReturn<OrderReturnInput, unknown, OrderReturnOutput>
type ReturnFieldsProps = { order: Order; form: OrderReturnForm }

export function ReturnFields({ order, form }: ReturnFieldsProps) {
  const { control, register, watch, formState } = form
  const locations = useStockLocations()
  return (
    <>
      <Controller
        control={control}
        name="items"
        render={({ field, fieldState }) => (
          <ReturnedGoodsFields
            lines={order.lines.map(({ id, code, size_name, unit, items }) => ({
              key: id,
              name: `${code} ${size_name}, ${messages.order.units[unit]}`,
              items,
            }))}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
      <SelectField
        label={texts.location}
        error={formState.errors.location_id?.message}
        choices={[
          { value: '', label: messages.form.choose },
          ...inUse(locations.data, watch('location_id')),
        ]}
        {...register('location_id')}
      />
      <TextAreaField
        label={texts.reason}
        maxLength={500}
        error={formState.errors.reason?.message}
        {...register('reason')}
      />
      <MoneyBackFields order={order} form={form} />
    </>
  )
}

function MoneyBackFields({ order, form: { register, watch } }: ReturnFieldsProps) {
  const accounts = useChoices('cash_accounts')
  const { money_back } = useReturnWorth(order.id, watch('items'))
  if (money_back === 0) return null
  return (
    <>
      <p>{texts.overpaid.replace('{amount}', formatRupiah(money_back))}</p>
      <SwitchField
        label={texts.refund}
        choices={toOptions(texts.refunds)}
        {...register('refund')}
      />
      {watch('refund') === 'now' ? (
        <SelectField
          label={texts.refundFrom}
          choices={inUse(accounts.data, watch('refund_from'))}
          {...register('refund_from')}
        />
      ) : (
        <p className="text-muted-foreground">
          {order.reseller_id ? texts.keptForReseller : texts.keptForBuyer}
        </p>
      )}
    </>
  )
}
