import { useCallback } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { readRows, writeRows } from '@/shared/entry-table/entry-rows'
import type { EntryValue } from '@/shared/entry-table/use-line-actions'
import type { FabricChoice } from './fabric-directory'
import type { ReceiveForm } from './receive-fields'
import { getLastPurchase } from './receive-requests'
import { fillPrices } from './use-receipt-rows'

export function useLastPurchase(form: ReceiveForm, value: EntryValue) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return useCallback(
    async ({ id, label, supplierId }: FabricChoice) => {
      const { getValues, setValue } = form
      const last = await getLastPurchase(client, brand.id, id).catch(() => null)
      if (last?.unit_price) {
        const rows = readRows(value.read())
        value.write(writeRows(fillPrices(rows, label, String(last.unit_price))))
      }
      if (getValues('supplier_id')) return
      setValue('supplier_id', last?.supplier_id ?? supplierId)
      if (!last) return
      setValue('payment', last.payment)
      if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
    },
    [client, brand.id, form, value],
  )
}
