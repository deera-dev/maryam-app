import { useQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { AlreadyOpened, OpeningDay, unpricedNote } from '@/shared/purchases/opening-day'
import type { FabricDirectory } from './fabric-directory'
import type { FabricOpeningInput, FabricOpeningOutput } from './opening-rules'
import type { ReceiptLine } from './receipt-rows'
import { type ReceiptForm, ReceiptTable } from './receipt-table'
import { listOpenedColors } from './receive-requests'
import { readTypedReceipt } from './receive-rules'
import { useReceiptRows, useRowsValue } from './use-receipt-rows'

const texts = messages.openingMaterial

export type FabricOpeningForm = UseFormReturn<
  FabricOpeningInput,
  unknown,
  FabricOpeningOutput
>
type OpeningFieldsProps = { form: FabricOpeningForm; fabrics: FabricDirectory }

function useOpenedNames(lines: ReceiptLine[], fabrics: FabricDirectory) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const opened = useQuery({
    queryKey: ['purchases', 'opened-colors', brand.id],
    queryFn: () => listOpenedColors(client, brand.id),
  })
  const names = lines.flatMap(({ fabric_id, colorway_id }) => {
    if (!colorway_id || !opened.data?.has(colorway_id)) return []
    const fabric = fabrics.choices.find(({ id }) => id === fabric_id)
    const color = fabric?.colors.choices.find(({ id }) => id === colorway_id)
    return [`${fabric?.label} ${color?.label}`]
  })
  return [...new Set(names)]
}

export function FabricOpeningFields({ form, fabrics }: OpeningFieldsProps) {
  const receiptForm = form as unknown as ReceiptForm
  const receipt = readTypedReceipt(form.watch(), fabrics, true)
  const value = useRowsValue(receiptForm)
  const events = useReceiptRows(value, fabrics, { isOpening: true })
  const { errors } = form.formState

  return (
    <ReceiptTable
      form={receiptForm}
      fabrics={fabrics}
      receipt={receipt}
      rows={{ value, events }}
      label={texts.fabricTable}
      hint={texts.fabricHint}
      note={unpricedNote(receipt.lines.map(({ unit_price }) => unit_price))}
      asksSupplier
      beforeSettings={<AlreadyOpened names={useOpenedNames(receipt.lines, fabrics)} />}
    >
      <OpeningDay
        day={form.register('counted_on')}
        dayError={errors.counted_on?.message}
        note={form.register('note')}
        noteError={errors.note?.message}
      />
    </ReceiptTable>
  )
}
