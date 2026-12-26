import { useCallback } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { BuyForm } from './buy-fields'
import { getLastSupplyPurchase } from './buy-requests'

export function useLastSupplyPurchase(form: BuyForm) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return useCallback(
    async (supplyId: string) => {
      const { getValues, setValue } = form
      if (getValues('supplier_id')) return
      const last = await getLastSupplyPurchase(client, brand.id, supplyId).catch(
        () => null,
      )
      if (!last || getValues('supplier_id')) return
      setValue('supplier_id', last.supplier_id)
      setValue('payment', last.payment)
      if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
    },
    [client, brand.id, form],
  )
}
