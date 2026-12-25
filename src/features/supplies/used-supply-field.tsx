import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import { RetryMessage } from '@/shared/retry-message'
import { formatSupply } from '@/shared/supplies/supply-names'
import { getSupply, getSupplyStock } from '@/shared/supplies/supply-queries'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import type { UsedSupply } from './used-supplies'

type UsedSupplyFieldProps = {
  used: UsedSupply
  onChange: (quantity: string) => void
  onRemove: () => void
}

export function UsedSupplyField({ used, onChange, onRemove }: UsedSupplyFieldProps) {
  const client = useClient()
  const supply = useQuery({
    queryKey: ['supplies', 'chosen', used.supply_id],
    queryFn: () => getSupply(client, used.supply_id),
  })
  const stock = useQuery({
    queryKey: ['supplies', 'stock', used.supply_id],
    queryFn: () => getSupplyStock(client, used.supply_id),
  })
  const failed = [supply, stock].find(({ isError, data }) => isError && !data)

  if (failed) {
    return <RetryMessage error={failed.error} onRetry={() => failed.refetch()} />
  }
  if (!supply.data || !stock.data) return <Loading />

  const { name, unit } = supply.data
  const left = formatSupply(stock.data.remaining, unit)
  const isShort = readQuantity(used.quantity) > stock.data.remaining
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <FormField
          label={name}
          inputMode="decimal"
          autoComplete="off"
          value={used.quantity}
          hint={messages.supply.left.replace('{amount}', left)}
          error={isShort ? messages.cutting.short.replace('{amount}', left) : undefined}
          onChange={({ target }) => onChange(target.value)}
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        className="mt-3.5"
        aria-label={messages.cutting.removeFabric.replace('{name}', name)}
        onClick={onRemove}
      >
        <X aria-hidden className="size-5" />
      </Button>
    </div>
  )
}
