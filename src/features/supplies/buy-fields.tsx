import type { UseFormReturn } from 'react-hook-form'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { SupplierField } from '@/shared/purchases/supplier-field'
import { type BuyInput, type BuyOutput, readTypedBought } from './buy-rules'
import type { SupplyDirectory } from './supply-directory'
import { type BoughtForm, SuppliesTotal, SupplyRows } from './supply-rows'
import { useLastSupplyPurchase } from './use-last-supply-purchase'

const texts = messages.buySupply

export type BuyForm = UseFormReturn<BuyInput, unknown, BuyOutput>
type BuyFieldsProps = { form: BuyForm; supplies: SupplyDirectory }

export function BuyFields({ form, supplies }: BuyFieldsProps) {
  return (
    <>
      <SupplyRows
        form={form as unknown as BoughtForm}
        supplies={supplies}
        bought={readTypedBought(form.watch(), supplies)}
        label={texts.table}
        hint={texts.hint}
        onChoose={useLastSupplyPurchase(form)}
      />
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <SupplierField form={form} />
        <PaymentFields form={form} />
      </div>
    </>
  )
}

export function BoughtTotal({ form, supplies }: BuyFieldsProps) {
  const { lines } = readTypedBought(form.watch(), supplies)
  return (
    <SuppliesTotal
      ids={lines.map(({ supply_id }) => supply_id)}
      total={lines.reduce((sum, { price }) => sum + (price ?? 0), 0)}
    />
  )
}
