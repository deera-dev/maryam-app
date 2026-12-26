import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getPurchaseDebt } from '@/shared/debts/debt-requests'
import { DebtStanding } from '@/shared/debts/debt-standing'

export function PurchaseDebt({ purchaseId }: { purchaseId: string }) {
  const client = useClient()
  const { data: debt } = useQuery({
    queryKey: ['purchases', 'debt', purchaseId],
    queryFn: () => getPurchaseDebt(client, purchaseId),
  })
  return debt ? <DebtStanding debt={debt} /> : null
}
