import { useQuery } from '@tanstack/react-query'
import { useId } from 'react'
import { z } from 'zod'
import { Label } from '@/shared/components/ui/label'
import { NativeSelect } from '@/shared/components/ui/native-select'
import { callAction } from '@/shared/lib/bff-action'
import { useCashAccountStore } from '@/shared/lib/cash-account-store'

const accountsSchema = z.object({
  accounts: z.array(z.object({ id: z.string(), name: z.string() })),
})

export function CashAccountPicker({ label }: { label: string }) {
  const id = useId()
  const accountId = useCashAccountStore((state) => state.accountId)
  const chooseAccount = useCashAccountStore((state) => state.chooseAccount)
  const accounts = useQuery({
    queryKey: ['cash-accounts'],
    queryFn: () => callAction('master-data', 'cash_accounts', accountsSchema),
    staleTime: 5 * 60 * 1000,
  }).data?.accounts
  if (!accounts) return null

  const [only] = accounts
  if (accounts.length < 2) {
    return (
      <p className="rounded-2xl border border-dashed px-4 py-3 text-muted-foreground text-sm">
        {only
          ? `${label}: ${only.name}`
          : 'Belum ada kas atau rekening. Owner menambahkannya dulu di aplikasi Maryam, menu Pengaturan.'}
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <NativeSelect
        id={id}
        value={
          accounts.some((account) => account.id === accountId) ? (accountId ?? '') : ''
        }
        onChange={(event) => chooseAccount(event.target.value)}
      >
        <option value="" disabled>
          Pilih kas atau rekening
        </option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id}>
            {account.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
