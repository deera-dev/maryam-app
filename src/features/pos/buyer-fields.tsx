import type { UseFormReturn } from 'react-hook-form'
import { KnownCustomers } from '@/shared/customers/known-customers'
import { PickedCustomer } from '@/shared/customers/picked-customer'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { isPhoneNumber, type SaleInput, type SaleOutput } from './sale-rules'

const texts = messages.sale

type BuyerFieldsProps = { form: UseFormReturn<SaleInput, unknown, SaleOutput> }

export function BuyerFields({ form }: BuyerFieldsProps) {
  const { register, watch, setValue, setFocus, formState } = form
  const { errors } = formState
  const name = watch('customer_name')
  const phone = watch('customer_phone')

  function fill(customerId: string, newName: string, newPhone = '') {
    setValue('customer_id', customerId, { shouldDirty: true })
    setValue('customer_name', newName, { shouldDirty: true })
    setValue('customer_phone', newPhone, { shouldDirty: true })
  }

  if (watch('customer_id') !== '') {
    return (
      <PickedCustomer
        name={name}
        onChange={() => {
          fill('', '')
          requestAnimationFrame(() => setFocus('customer_name'))
        }}
      />
    )
  }
  return (
    <>
      <FormField
        label={phone === '' ? texts.customer : texts.customerShort}
        hint={phone === '' ? messages.order.optional : undefined}
        autoComplete="off"
        maxLength={100}
        error={errors.customer_name?.message}
        {...register('customer_name')}
      />
      <KnownCustomers
        typed={name}
        onPick={({ id, name: known }) => fill(id, known)}
        nobody={
          isPhoneNumber(name) ? (
            <Button
              variant="outline"
              onClick={() => {
                fill('', '', name.trim())
                setFocus('customer_name')
              }}
            >
              {texts.newNumber.replace('{number}', name.trim())}
            </Button>
          ) : null
        }
      />
      {(name.trim() !== '' && !isPhoneNumber(name)) || phone !== '' ? (
        <FormField
          label={messages.customer.phone}
          hint={texts.phoneHint}
          type="tel"
          autoComplete="off"
          error={errors.customer_phone?.message}
          {...register('customer_phone')}
        />
      ) : null}
      {isPhoneNumber(phone) ? (
        <KnownCustomers typed={phone} onPick={({ id, name: known }) => fill(id, known)} />
      ) : null}
    </>
  )
}
