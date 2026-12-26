import { KnownCustomers } from '@/shared/customers/known-customers'
import { PickedCustomer } from '@/shared/customers/picked-customer'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { OrderFormState } from './order-form'
import { type Buyer, fillBuyer, nobody } from './order-rules'

const texts = messages.order
const fewestDigits = 6

export function OnlineBuyerFields({ form }: { form: OrderFormState }) {
  const { register, watch, setValue, setFocus, formState } = form
  const { errors, isSubmitted } = formState
  const isPicked = watch('customer_id') !== ''
  const phone = watch('phone')

  function fill(buyer: Buyer) {
    for (const [field, value] of Object.entries(fillBuyer(buyer))) {
      setValue(field as keyof ReturnType<typeof fillBuyer>, value, {
        shouldDirty: true,
        shouldValidate: isSubmitted,
      })
    }
  }

  return (
    <>
      {isPicked ? (
        <PickedCustomer
          name={watch('customer_name')}
          onChange={() => {
            fill(nobody)
            requestAnimationFrame(() => setFocus('customer_name'))
          }}
        />
      ) : (
        <>
          <FormField
            label={texts.customer}
            hint={messages.customer.typeToFind}
            autoComplete="off"
            error={errors.customer_name?.message}
            {...register('customer_name')}
          />
          <KnownCustomers typed={watch('customer_name')} onPick={fill} />
        </>
      )}
      <FormField
        label={texts.phone}
        hint={isPicked ? messages.customer.kept : messages.customer.phoneHint}
        type="tel"
        autoComplete="off"
        error={errors.phone?.message}
        {...register('phone')}
      />
      {isPicked || phone.replace(/\D/g, '').length < fewestDigits ? null : (
        <KnownCustomers typed={phone} onPick={fill} />
      )}
      <TextAreaField
        label={texts.address}
        hint={isPicked ? messages.customer.kept : texts.optional}
        error={errors.address?.message}
        {...register('address')}
      />
    </>
  )
}
