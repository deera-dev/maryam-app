import { ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { cn } from '@/shared/cn'
import { Hint } from '@/shared/hints/hint'
import { messages } from '@/shared/messages'
import { SellableCatalog } from '@/shared/selling/sellable-catalog'
import { SoldLineList } from '@/shared/selling/sold-line-list'
import { readSoldLines, type SoldLine, writeSoldLines } from '@/shared/selling/sold-lines'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'
import { BuyerFields } from './buyer-fields'
import { LastSale } from './last-sale'
import { PayFields } from './pay-fields'
import type { PaidSale, SaleInput, SaleOutput } from './sale-rules'
import { useCart } from './use-cart'

const texts = messages.sale

type SaleFieldsProps = {
  form: UseFormReturn<SaleInput, unknown, SaleOutput>
  stores: { value: string; label: string }[]
  lastSale: PaidSale | undefined
}

export function SaleFields({ form, stores, lastSale }: SaleFieldsProps) {
  const { register, watch, getValues, setValue, formState } = form
  const cart = useCart()
  const locationId = watch('location_id')
  const lines = readSoldLines(watch('lines'))
  const { errors, isSubmitted } = formState
  const [isNextBuyer] = useState(lastSale !== undefined)
  const [showsLast, setShowsLast] = useState(true)

  useEffect(() => {
    if (isNextBuyer) window.scrollTo({ top: 0 })
  }, [isNextBuyer])

  function change(next: SoldLine[]) {
    setValue('lines', writeSoldLines(next), {
      shouldDirty: true,
      shouldValidate: isSubmitted,
    })
  }

  return (
    <div className="grid items-start gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <section
        aria-label={messages.selling.catalog}
        className={cn('flex min-w-0 flex-col gap-4', cart.isOpen && 'max-lg:hidden')}
      >
        {lastSale && showsLast && lines.length === 0 ? (
          <LastSale {...lastSale} onDone={() => setShowsLast(false)} />
        ) : null}
        {stores.length > 1 ? (
          <SelectField
            label={texts.store}
            error={errors.location_id?.message}
            choices={[{ value: '', label: messages.form.choose }, ...stores]}
            {...register('location_id')}
          />
        ) : (
          <p className="font-semibold">{stores[0]?.label}</p>
        )}
        <Hint name="sale" />
        {locationId ? (
          <SellableCatalog
            key={locationId}
            locationId={locationId}
            lines={lines}
            onChange={(update) => change(update(readSoldLines(getValues('lines'))))}
          />
        ) : (
          <p>{texts.pickStore}</p>
        )}
      </section>
      <section
        aria-label={texts.cart}
        className={cn('flex min-w-0 flex-col gap-5', !cart.isOpen && 'max-lg:hidden')}
      >
        <Button
          variant="outline"
          size="sm"
          className="self-start lg:hidden"
          onClick={cart.close}
        >
          <ChevronLeft aria-hidden className="size-5" />
          {texts.addMore}
        </Button>
        <h2 className="title text-2xl">{texts.cart}</h2>
        <SoldLineList locationId={locationId} lines={lines} onChange={change} />
        {errors.lines ? (
          <p role="alert" className="px-5 text-destructive">
            {errors.lines.message}
          </p>
        ) : null}
        <PayFields form={form} />
        <BuyerFields form={form} />
      </section>
    </div>
  )
}
