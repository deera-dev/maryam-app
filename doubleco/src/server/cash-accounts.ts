import { useCashAccountStore } from '@/shared/lib/cash-account-store'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { read } from './database'
import { Rejection } from './rejection'

export async function listCashAccounts() {
  return read(
    supabase
      .from('cash_accounts')
      .select('id, name')
      .eq('brand_id', await brandId())
      .is('archived_at', null)
      .order('name'),
  )
}

export async function chooseCashAccount() {
  const accounts = await listCashAccounts()
  const { accountId } = useCashAccountStore.getState()
  const chosen =
    accounts.length === 1 ? accounts[0] : accounts.find(({ id }) => id === accountId)
  if (accounts.length === 0) throw new Rejection('CASH_ACCOUNT_MISSING')
  if (!chosen) throw new Rejection('CASH_ACCOUNT_REQUIRED')
  return chosen.id
}
