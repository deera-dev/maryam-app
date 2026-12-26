import { useQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { AlreadyOpened, OpeningDay, unpricedNote } from '@/shared/purchases/opening-day'
import { listOpenedSupplies } from './buy-requests'
import { readTypedBought } from './buy-rules'
import type { SupplyOpeningInput, SupplyOpeningOutput } from './opening-rules'
import type { SupplyDirectory } from './supply-directory'
import { type BoughtForm, SuppliesTotal, SupplyRows } from './supply-rows'

const texts = messages.openingMaterial

type SupplyOpeningForm = UseFormReturn<SupplyOpeningInput, unknown, SupplyOpeningOutput>
type OpeningFieldsProps = { form: SupplyOpeningForm; supplies: SupplyDirectory }

export function SupplyOpeningFields({ form, supplies }: OpeningFieldsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const opened = useQuery({
    queryKey: ['purchases', 'opened-supplies', brand.id],
    queryFn: () => listOpenedSupplies(client, brand.id),
  })
  const counted = readTypedBought(form.watch(), supplies, 'unit_price')
  const names = supplies.choices.flatMap(({ id, label }) =>
    opened.data?.has(id) && counted.lines.some(({ supply_id }) => supply_id === id)
      ? [label]
      : [],
  )
  const { errors } = form.formState

  return (
    <>
      <SupplyRows
        form={form as unknown as BoughtForm}
        supplies={supplies}
        bought={counted}
        label={texts.supplyTable}
        hint={texts.supplyHint}
        note={unpricedNote(counted.lines.map(({ price }) => price))}
        pricedBy="unit_price"
      />
      <AlreadyOpened names={names} />
      <div className="grid w-full min-w-0 gap-5 lg:grid-cols-2 lg:items-start">
        <OpeningDay
          day={form.register('counted_on')}
          dayError={errors.counted_on?.message}
          note={form.register('note')}
          noteError={errors.note?.message}
        />
      </div>
    </>
  )
}

export function OpenedTotal({ form, supplies }: OpeningFieldsProps) {
  const { lines } = readTypedBought(form.watch(), supplies, 'unit_price')
  return (
    <SuppliesTotal
      ids={lines.map(({ supply_id }) => supply_id)}
      total={lines.reduce(
        (sum, { price, quantity }) => sum + Math.round((price ?? 0) * quantity),
        0,
      )}
    />
  )
}
