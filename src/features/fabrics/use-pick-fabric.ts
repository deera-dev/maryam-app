import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { getFabric } from '@/shared/fabrics/fabric-queries'
import type { ReceiveForm } from './receive-fields'
import { getLastPurchase } from './receive-requests'

export function usePickFabric({ getValues, setValue }: ReceiveForm) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return async function pickFabric(fabricId: string) {
    if (getValues('fabric_id') === fabricId) return
    setValue('fabric_id', fabricId, { shouldValidate: true })
    setValue('colorways', '{}')
    setValue('unit_price', '')

    const [fabric, last] = await Promise.all([
      getFabric(client, fabricId),
      getLastPurchase(client, brand.id, fabricId),
    ]).catch(() => [null, null])
    if (!fabric || getValues('fabric_id') !== fabricId) return

    setValue('unit', fabric.unit)
    setValue('supplier_id', last?.supplier_id ?? fabric.supplier_id)
    if (!last) return
    if (last.unit_price && !getValues('unit_price')) {
      setValue('unit_price', String(last.unit_price))
    }
    setValue('payment', last.payment)
    if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
  }
}
