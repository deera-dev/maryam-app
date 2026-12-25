import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import type { BuyForm } from './buy-fields'
import { getLastSupplyPurchase } from './buy-requests'

export function useBuyRows(form: BuyForm) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return useMemo(() => {
    const { getValues, setValue } = form
    const value: EntryValue = {
      read: () => getValues('rows'),
      write: (rows) =>
        setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }

    async function fillFromLast(supplyId: string) {
      if (getValues('supplier_id')) return
      const last = await getLastSupplyPurchase(client, brand.id, supplyId).catch(
        () => null,
      )
      if (!last || getValues('supplier_id')) return
      setValue('supplier_id', last.supplier_id)
      setValue('payment', last.payment)
      if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
    }

    const events: RowEvents = {
      onChoose: (_place, _column, choice) => fillFromLast(choice.id),
    }
    return { value, events }
  }, [client, brand.id, form])
}
