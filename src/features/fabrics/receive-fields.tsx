import type { UseFormReturn } from 'react-hook-form'
import { messages } from '@/shared/messages'
import { PaymentFields } from '@/shared/purchases/payment-fields'
import { ChoiceField } from '@/shared/records/choice-field'
import type { FabricDirectory } from './fabric-directory'
import { type ReceiptForm, ReceiptTable } from './receipt-table'
import { type ReceiveInput, type ReceiveOutput, readTypedReceipt } from './receive-rules'
import { useLastPurchase } from './use-last-purchase'
import { useReceiptRows, useRowsValue } from './use-receipt-rows'

const texts = messages.receiveFabric

export type ReceiveForm = UseFormReturn<ReceiveInput, unknown, ReceiveOutput>
type ReceiveFieldsProps = { form: ReceiveForm; fabrics: FabricDirectory }

export function ReceiveFields({ form, fabrics }: ReceiveFieldsProps) {
  const receiptForm = form as unknown as ReceiptForm
  const value = useRowsValue(receiptForm)
  const onFabric = useLastPurchase(form, value)
  const events = useReceiptRows(value, fabrics, { onFabric })

  return (
    <ReceiptTable
      form={receiptForm}
      fabrics={fabrics}
      receipt={readTypedReceipt(form.watch(), fabrics)}
      rows={{ value, events }}
      label={texts.table}
      hint={texts.hint}
    >
      <ChoiceField
        table="suppliers"
        label={messages.purchase.supplier}
        control={form.control}
        name="supplier_id"
      />
      <PaymentFields form={form} />
    </ReceiptTable>
  )
}
